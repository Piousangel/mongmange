#!/usr/bin/env node
// 스토어 출시 키트 통합 자동 검사기(ASO 정본 글자 수 · 금지어/R11/plist 키/권한 오표기 0건 · 12장 1290×2796 RGB PNG · D-Day 10분 키트 정합성).
// 순수 Node 내장만 사용(네트워크 0 · 외부 의존성 0).
// 사용: node scripts/check-store-kit.mjs [--json] [--root <dir>]
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePngHeader, parseStoreListing } from './rc1-preflight.mjs';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const EXPECTED_SCREENSHOT_SLUGS = [
  '01-grown-morning.png',
  '02-night-water.png',
  '03-inkstone-word.png',
  '04-hanji-postcard.png',
  '05-quiet-widget.png',
  '06-offline-private.png',
];

export const SCREENSHOT_WIDTH = 1290;
export const SCREENSHOT_HEIGHT = 2796;
export const SCREENSHOT_MAX_BYTES = 8 * 1024 * 1024;

const FORBIDDEN_FILENAME_RE = /r11|k3|stay[-_]?close|crisis/i;

const KIT_BANNED_RULES = [
  { label: '느낌표 금지', re: /[!！]/ },
  { label: '이모지 금지', re: /\p{Extended_Pictographic}/u },
  {
    label: '죄책감·벌칙·스트릭·강요 금지',
    re: /죄책감|벌칙|스트릭|연속\s*출석|연속\s*기록|놓치지\s*마세요|죽어요|\bguilt(?:y)?\b|\bpenalt(?:y|ies)\b|\bpunish(?:ment|ing|ed)?\b|\bstreaks?\b|don't\s+miss/i,
  },
  {
    label: '의료·치료·정신건강 효능 단정 금지',
    re: /불면증\s*치료|우울증\s*치료|힐링|치유|명상|마음\s*건강|스트레스|불안|우울|감정|일기|\bzen\b|\brelax(?:ing|ation)?\b|\btherapy\b|\bmental\s+health\b|\bmood\b|\bjournal(?:ing)?\b|\bcure\b|\bmedical\s+treatment\b|\btreat\s+(?:insomnia|depression|anxiety|stress|illness|disease)\b/i,
  },
  { label: '타사 상표·앱 이름 금지', re: /다마고치|\btamagotchi\b|\bfinch\b|\bcalm\b/i },
  { label: '아동 대상 오인 금지', re: /아이들|어린이|키즈|친구들아|\bkids\b|\bchildren\b/i },
  { label: 'AI·방치형·과장 금지', re: /인공지능|\bAI\b|방치형|최초|유일|1위|최고의|완전\s*무료|어디로도|\bnever\b/i },
  {
    label: '위기 기능 공개 홍보 금지',
    re: /이야기\s*나눌\s*곳|곁에\s*와\s*주는\s*말|위기\s*(?:대응|상담|지원|쪽지)|자살|자해|\b(?:suicide|self-?harm|helpline|crisis|hotline|lifeline)\b/i,
  },
  {
    label: '개발자 내부 파일명·plist 키 노출 금지',
    re: /PrivacyInfo\.xcprivacy|NSPrivacyTracking|NSPhotoLibraryAddUsageDescription|Info\.plist/i,
  },
  {
    label: '권한 사실 불일치 표현 금지',
    re: /권한\s*요청\s*0건|\bzero\s+permissions\b/i,
  },
];

const WIDGET_R11_COUNT_RE = /\d+\s*밤|\d+번째\s*밤|\bNight\s*\d+\b|\b\d+\s*Nights?\b/i;

const ALLOWED_D05_RE = /no\s+ads\s+that\s+cover\s+the\s+screen|no\s+screen-covering\s+ads|화면을\s*가리는\s*광고(?:(?:가|는|은)?\s*없(?:어요|습니다|음)?)?/gi;
const STANDALONE_AD_FREE_RE = /광고(?:가|는|은)?\s*없|결제(?:가|는|은)?\s*없|\bno\s+ads\b|\bad[-\s]?free\b/i;

function charLen(s) {
  return [...String(s ?? '')].length;
}

function utf8Bytes(s) {
  return Buffer.byteLength(String(s ?? ''), 'utf8');
}

function checkBanned(label, text, errors) {
  const s = String(text ?? '');
  for (const rule of KIT_BANNED_RULES) {
    const m = rule.re.exec(s);
    if (m) errors.push(`${label}: ${rule.label} ('${m[0]}')`);
  }
  const stripped = s.replace(ALLOWED_D05_RE, '');
  const adMatch = STANDALONE_AD_FREE_RE.exec(stripped);
  if (adMatch) {
    errors.push(`${label}: 단독 광고/결제 없음 약속 금지('${adMatch[0]}')`);
  }
}

/** 문자열 리터럴(큰따옴표·작은따옴표·백틱·HTML 텍스트 노드)을 폭넓게 추출 */
export function extractCopySnippets(sourceText) {
  const snippets = [];
  const patterns = [
    /"([^"\n\\]*(?:\\.[^"\n\\]*)*)"/g,
    /'([^'\n\\]*(?:\\.[^'\n\\]*)*)'/g,
    /`([^`\\]*(?:\\.[^`\\]*)*)`/g,
    />([^<>{}\n]{2,200})</g,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(sourceText)) !== null) {
      const val = m[1].trim();
      if (!val) continue;
      if (/^(?:\/|https?:|data:|#|--|rgba?\(|linear-gradient|radial-gradient)/.test(val)) continue;
      if (/\.(?:png|jpg|jpeg|webp|ttf|ttc|otf|css|html|js|mjs|py)$/i.test(val)) continue;
      snippets.push(val);
    }
  }
  return snippets;
}

export function checkAsoStoreListing(rootDir) {
  const errors = [];
  const p = path.join(rootDir, 'docs/release/store-listing.md');
  if (!existsSync(p)) {
    return { id: 'aso-store-listing', label: 'ASO 정본(store-listing.md) 한·영 상한 및 금지어', ok: false, errors: ['docs/release/store-listing.md 없음'] };
  }
  const md = readFileSync(p, 'utf8');
  const m = parseStoreListing(md);

  const limits = [
    ['App Store/Play 제목(ko)', m.koName?.text, 30, 'chars'],
    ['App Store 부제(ko)', m.koSubtitle?.text, 30, 'chars'],
    ['App Store 부제(en)', m.enSubtitle?.text, 30, 'chars'],
    ['Google Play 짧은 설명(ko)', m.shortDesc.ko?.text, 80, 'chars'],
    ['Google Play 짧은 설명(en)', m.shortDesc.en?.text, 80, 'chars'],
    ['App Store 홍보 문구(ko)', m.promoText.ko?.text, 170, 'chars'],
    ['App Store 홍보 문구(en)', m.promoText.en?.text, 170, 'chars'],
    ['긴 설명(ko)', m.longDesc.ko?.text, 4000, 'chars'],
    ['긴 설명(en)', m.longDesc.en?.text, 4000, 'chars'],
    ['App Store 키워드(ko)', m.keywords.ko?.text, 100, 'bytes'],
    ['App Store 키워드(en)', m.keywords.en?.text, 100, 'bytes'],
  ];

  const metrics = {};
  for (const [label, text, max, unit] of limits) {
    if (!text) {
      errors.push(`${label}: 비어 있음 또는 파싱 실패`);
      continue;
    }
    const len = unit === 'bytes' ? utf8Bytes(text) : charLen(text);
    metrics[label] = { len, max, unit };
    if (len > max) errors.push(`${label}: ${len}${unit} > 상한 ${max}${unit}`);
    if (unit === 'bytes' && charLen(text) > 100) errors.push(`${label}: 글자 수 ${charLen(text)} > 100`);
    checkBanned(label, text, errors);
  }

  if (!m.enNameCandidates.length) {
    errors.push('App Store/Play 제목(en) 후보 누락');
  } else {
    for (const c of m.enNameCandidates) {
      const len = charLen(c.name);
      if (len > 30) errors.push(`App Store/Play 제목(en ${c.name}): ${len}자 > 30자`);
      checkBanned(`App Store/Play 제목(en ${c.name})`, c.name, errors);
    }
  }

  if (m.captions.length < 6) {
    errors.push(`8절 스크린샷 캡션 개수(${m.captions.length}) < 6종`);
  } else {
    for (const cap of m.captions) {
      checkBanned(`8절 캡션 #${cap.index}(ko)`, cap.ko, errors);
      checkBanned(`8절 캡션 #${cap.index}(en)`, cap.en, errors);
    }
  }

  // 8-1절 스토어 등록용 6종 스크린샷 세트(S1..S6) 정합성 및 금지어 검사
  const kitRows = [...md.matchAll(/^\|\s*(S[1-6])\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*`?([^|`\s]+)`?\s*\|$/gm)];
  if (kitRows.length !== 6) {
    errors.push(`store-listing.md 8-1절 스토어 스크린샷 키트 행 수(${kitRows.length}) ≠ 6종`);
  } else {
    for (const [, code, , koHead, enHead, fileName] of kitRows) {
      checkBanned(`8-1절 ${code}(ko)`, koHead.trim(), errors);
      checkBanned(`8-1절 ${code}(en)`, enHead.trim(), errors);
      if (!EXPECTED_SCREENSHOT_SLUGS.includes(fileName)) {
        errors.push(`8-1절 ${code} 파일명 불일치: '${fileName}'`);
      }
      if (FORBIDDEN_FILENAME_RE.test(fileName)) {
        errors.push(`8-1절 ${code} 파일명에 내부 거버넌스 코드명 금지: '${fileName}'`);
      }
    }
  }

  for (const slug of EXPECTED_SCREENSHOT_SLUGS) {
    if (!md.includes(slug)) {
      errors.push(`store-listing.md 8-1절에 스크린샷 파일명 '${slug}' 누락`);
    }
  }
  if (md.includes('06-privacy-r11-k3.png')) {
    errors.push('store-listing.md에 구 내부 코드명 파일(06-privacy-r11-k3.png) 잔존');
  }

  return { id: 'aso-store-listing', label: 'ASO 정본(store-listing.md) 한·영 상한 · 6종 정합 · 금지어 0건', ok: errors.length === 0, errors, metrics };
}

export function checkStoreScreenshots12(rootDir) {
  const errors = [];
  const checked = [];

  for (const lang of ['ko', 'en']) {
    const langDir = path.join(rootDir, 'docs/release/screenshots', lang);
    if (!existsSync(langDir)) {
      errors.push(`디렉터리 없음: docs/release/screenshots/${lang}`);
      continue;
    }
    const actualFiles = readdirSync(langDir)
      .filter((f) => f !== '.DS_Store' && f !== 'README.md')
      .sort();
    for (const f of actualFiles) {
      if (FORBIDDEN_FILENAME_RE.test(f)) {
        errors.push(`내부 코드명/금지 파일명 잔존: docs/release/screenshots/${lang}/${f}`);
      }
      if (!EXPECTED_SCREENSHOT_SLUGS.includes(f)) {
        errors.push(`예상 목록 밖 잔여 파일: docs/release/screenshots/${lang}/${f}`);
      }
    }
    for (const slug of EXPECTED_SCREENSHOT_SLUGS) {
      const rel = `docs/release/screenshots/${lang}/${slug}`;
      const full = path.join(rootDir, rel);
      if (!existsSync(full)) {
        errors.push(`누락: ${rel}`);
        continue;
      }
      const buf = readFileSync(full);
      const hdr = parsePngHeader(buf);
      if (!hdr) {
        errors.push(`유효한 PNG가 아님: ${rel}`);
        continue;
      }
      if (hdr.width !== SCREENSHOT_WIDTH || hdr.height !== SCREENSHOT_HEIGHT) {
        errors.push(`해상도 불일치(${rel}): ${hdr.width}×${hdr.height} ≠ ${SCREENSHOT_WIDTH}×${SCREENSHOT_HEIGHT}`);
      }
      if (hdr.hasAlpha) {
        errors.push(`알파 채널 포함(${rel}): 스토어 제출 거절 위험(무알파 RGB 필수)`);
      }
      if (buf.length > SCREENSHOT_MAX_BYTES) {
        errors.push(`용량 초과(${rel}): ${buf.length}B > ${SCREENSHOT_MAX_BYTES}B`);
      }
      checked.push({ rel, width: hdr.width, height: hdr.height, hasAlpha: hdr.hasAlpha, bytes: buf.length });
    }
  }

  return {
    id: 'screenshots-12',
    label: `스토어 스크린샷 12장(ko 6 + en 6) ${SCREENSHOT_WIDTH}×${SCREENSHOT_HEIGHT} 무알파 RGB PNG 규격`,
    ok: errors.length === 0 && checked.length === 12,
    errors,
    count: checked.length,
    files: checked,
  };
}

export function checkScreenshotScriptCopy(rootDir) {
  const errors = [];
  const scriptPath = path.join(rootDir, 'scripts/render-store-screenshots.py');
  if (!existsSync(scriptPath)) {
    return { id: 'screenshot-copy', label: '스크린샷 렌더러 카피·R11·plist 키·권한 정합성', ok: false, errors: ['scripts/render-store-screenshots.py 없음'] };
  }
  const src = readFileSync(scriptPath, 'utf8');

  // COPY_START..COPY_END 구역(없으면 독스트링 제외 전체)에서 큰따옴표·작은따옴표·백틱·HTML 텍스트 노드 전수 스캔
  const startMarker = '# === COPY_START ===';
  const endMarker = '# === COPY_END ===';
  const sIdx = src.indexOf(startMarker);
  const eIdx = src.indexOf(endMarker);
  const body = sIdx >= 0 && eIdx > sIdx ? src.slice(sIdx + startMarker.length, eIdx) : src.replace(/^"""[\s\S]*?"""/m, '');

  for (const val of extractCopySnippets(body)) {
    checkBanned(`render-store-screenshots.py("${val.slice(0, 60)}")`, val, errors);
  }

  // 위젯 슬라이드(WIDGET_COPY_START..WIDGET_COPY_END) R11 숫자 카운트 전면 차단
  const wStart = '# === WIDGET_COPY_START ===';
  const wEnd = '# === WIDGET_COPY_END ===';
  const wsIdx = src.indexOf(wStart);
  const weIdx = src.indexOf(wEnd);
  if (wsIdx >= 0 && weIdx > wsIdx) {
    const widgetBlock = src.slice(wsIdx + wStart.length, weIdx);
    for (const val of extractCopySnippets(widgetBlock)) {
      const hit = WIDGET_R11_COUNT_RE.exec(val);
      if (hit) {
        errors.push(`위젯 스크린샷 R11 금지 숫자 카운트 포함('${hit[0]}' in "${val}")`);
      }
    }
  } else {
    errors.push('render-store-screenshots.py에 WIDGET_COPY_START..WIDGET_COPY_END 마커 누락(R11 위젯 자동 검사 불가)');
  }

  if (src.includes('if False')) {
    errors.push('render-store-screenshots.py에 데드코드(if False) 잔존');
  }
  if (src.includes('06-privacy-r11-k3.png')) {
    errors.push('render-store-screenshots.py에 구 내부 코드명 파일(06-privacy-r11-k3.png) 잔존');
  }

  return {
    id: 'screenshot-copy',
    label: '스크린샷 렌더러 카피·R11 위젯 무추적·plist 키·권한·데드코드 0건',
    ok: errors.length === 0,
    errors,
  };
}

export function checkDdayKitDoc(rootDir) {
  const errors = [];
  const rel = 'docs/release/DDAY-10MIN-TESTFLIGHT-KIT.md';
  const full = path.join(rootDir, rel);
  if (!existsSync(full)) {
    return { id: 'dday-kit-doc', label: 'D-Day 10분 TestFlight 키트 문서 및 누락값 4칸 명세', ok: false, errors: [`${rel} 없음`] };
  }
  const md = readFileSync(full, 'utf8');
  const requiredTokens = [
    ['privacy-policy-tester.ko.md', '한국어 테스터판 개인정보처리방침 경로'],
    ['privacy-policy-tester.en.md', '영어 테스터판 개인정보처리방침 경로'],
    ['[게시일 — 오너 기입]', '개인정보 공란 #1(한국어 시행일)'],
    ['[성명 또는 상호 — 오너 기입]', '개인정보 공란 #2(한국어 보호책임자)'],
    ['[Posting date — owner to fill]', '개인정보 공란 #3(영어 시행일)'],
    ['[Name or business name — owner to fill]', '개인정보 공란 #4(영어 보호책임자)'],
    ['apps/mobile/app.json', 'Apple Team ID 위치(app.json)'],
    ['apps/mobile/eas.json', 'ASC App ID 위치(eas.json)'],
    ['scripts/wire-dday-inputs.mjs', '1명령 치환 스크립트 안내'],
    ['scripts/rc1-preflight.mjs', '사전 게이트 안내'],
    ['scripts/check-store-kit.mjs', '스토어 키트 자동 검사기 안내'],
    ['06-offline-private.png', '신규 6번 스크린샷 파일명 정합'],
  ];
  for (const [token, desc] of requiredTokens) {
    if (!md.includes(token)) {
      errors.push(`${rel}에 필수 항목 누락(${desc}): ${token}`);
    }
  }
  if (md.includes('06-privacy-r11-k3.png')) {
    errors.push(`${rel}에 구 내부 코드명 파일(06-privacy-r11-k3.png) 잔존`);
  }
  if (!existsSync(path.join(rootDir, 'scripts/wire-dday-inputs.mjs'))) {
    errors.push('scripts/wire-dday-inputs.mjs 파일 누락');
  }
  return { id: 'dday-kit-doc', label: 'D-Day 10분 TestFlight 키트 문서 및 누락값 4칸 명세', ok: errors.length === 0, errors };
}

export function runStoreKitCheck(rootDir = DEFAULT_ROOT) {
  const results = [
    checkAsoStoreListing(rootDir),
    checkStoreScreenshots12(rootDir),
    checkScreenshotScriptCopy(rootDir),
    checkDdayKitDoc(rootDir),
  ];
  return {
    ok: results.every((r) => r.ok),
    results,
  };
}

function resolveRealPath(p) {
  try {
    return realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

if (
  process.argv[1] &&
  resolveRealPath(path.resolve(process.argv[1])) === resolveRealPath(fileURLToPath(import.meta.url))
) {
  const argv = process.argv.slice(2);
  let json = false;
  let rootDir = DEFAULT_ROOT;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--json') json = true;
    else if (argv[i] === '--root' && argv[i + 1]) rootDir = path.resolve(argv[++i]);
    else {
      console.error(`check-store-kit: 모르는 인자 ${argv[i]}`);
      process.exit(2);
    }
  }

  const report = runStoreKitCheck(rootDir);
  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    for (const r of report.results) {
      console.log(`${r.ok ? 'PASS' : 'FAIL'} [${r.id}] ${r.label}`);
      for (const e of r.errors) console.log(`  - ${e}`);
    }
    const passed = report.results.filter((r) => r.ok).length;
    console.log(`\nStore Kit check: ${report.ok ? 'PASS' : 'FAIL'} (${passed}/${report.results.length})`);
  }
  process.exit(report.ok ? 0 : 1);
}
