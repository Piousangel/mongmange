#!/usr/bin/env node
// Zero-Developer-Chrome CI 스캐너(01-UI-COMPONENT-CRAFT-BIBLE.md §7-2 + 1227-evening-mvp-spec.md 9종 금지표).
// 사용법: node scripts/check-zero-dev-chrome.mjs [검사할_디렉토리]
// 주석 · import/export/type/interface · 개발 전용 파일(DevPanel/StrokeDevBar/test)은 제외하고
// 실제 사용자 화면에 렌더되는 JSX 텍스트(>text<), UI 문자열 prop, JSON 카피 값만 정밀 스캔한다(오탐 0건).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ZERO_DEV_CHROME_RULES = [
  { id: 'DEV_WAVE', re: /\b(?:Wave\s*[0-9]+|Phase\s*B[0-9]+|RC[0-9]+|v3-slice)\b/i, msg: '내부 스프린트/차수 표기 노출 금지' },
  { id: 'DEV_AAA', re: /\b(?:AAA(?:\s*[0-9.]+:1)?|WCAG|fontScale)\b/, msg: '접근성 등급/기술 수치 사용자 화면 노출 금지' },
  { id: 'DEV_SDK', re: /SDK\s*0줄/i, msg: '기술 구현 스펙(SDK 0줄) 노출 금지' },
  { id: 'DEV_STORE', re: /\b(?:supporterStore|voicePhotoLetters|conceptV3)\b/, msg: '내부 스토어/플래그 식별자 노출 금지' },
  { id: 'DEV_STACK', re: /\b(?:ParentStack|ChildStack|DevMenuHost)\b/, msg: '내부 네비게이션 스택명 노출 금지' },
  { id: 'ELDER_NO_PAY', re: /광고[·・,\s]*결제창\s*0%/, msg: '어르신 홈에 광고·결제창 문구 노출 금지' },
  { id: 'DEV_BADGE', re: /(?:^|[\s>"'`[({])DEV(?:[\s<"'`\]})}:]|$)/, msg: 'DEV 플로팅 배지 노출 금지' },
  { id: 'ENV_MISSING', re: /\[설정\s*필요\]/, msg: '미설정 환경 경고 배지 노출 금지' },
  { id: 'DEV_META', re: /(?:\/Users\/|feat\/[a-z0-9._-]+|←\s*App\b)/, msg: '개발자 경로/브랜치/스파이크 크롬 노출 금지' },
];

const DEV_ONLY_FILE_RE = /\.test\.|\.spec\.|Dev(?:Bar|Menu|Panel)|StrokeDev|NetBoard|CloudBoard/i;

export function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1');
}

export function extractUserFacingSegments(file, rawSrc) {
  const segs = [];
  if (file.endsWith('.json')) {
    rawSrc.split('\n').forEach((line, idx) => {
      if (/^\s*"_/.test(line)) return;
      for (const m of line.matchAll(/:\s*"([^"]+)"/g)) {
        segs.push({ line: idx + 1, text: m[1] });
      }
    });
    return segs;
  }

  const lines = stripComments(rawSrc).split('\n');
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (/^(?:import|export\s+(?:type|interface)|type\s+|interface\s+|declare\s+)/.test(trimmed)) return;
    if (/^\s*(?:testID|name|initialRouteName|screenOptions)\s*=/.test(trimmed)) return;

    // 1) 미인용 JSX 텍스트 (>DEV<, >Wave 5< 등)
    for (const m of line.matchAll(/>([^<>{}]+)</g)) {
      const txt = m[1].trim();
      if (txt) segs.push({ line: idx + 1, text: txt });
    }
    // 2) 사용자 노출 문자열 프로퍼티
    for (const m of line.matchAll(
      /\b(?:label|title|text|subtitle|badge|message|accessibilityLabel|accessibilityHint|body|headerTitle)\s*[:=]\s*(?:["'`]([^"'`]+)["'`]|\{\s*["'`]([^"'`]+)["'`]\s*\})/g,
    )) {
      const txt = (m[1] || m[2] || '').trim();
      if (txt) segs.push({ line: idx + 1, text: txt });
    }
  });
  return segs;
}

export function scanSource(file, rawSrc) {
  const hits = [];
  for (const seg of extractUserFacingSegments(file, rawSrc)) {
    for (const rule of ZERO_DEV_CHROME_RULES) {
      if (rule.re.test(seg.text)) {
        hits.push({ file, line: seg.line, id: rule.id, msg: rule.msg, sample: seg.text.slice(0, 80) });
      }
    }
  }
  return hits;
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === '__tests__' || entry.name === 'dev') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(tsx|ts|json|html|svg)$/.test(entry.name) && !DEV_ONLY_FILE_RE.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

export function scanDirectory(targetDir) {
  const hits = [];
  for (const file of walk(targetDir)) {
    const raw = fs.readFileSync(file, 'utf8');
    hits.push(...scanSource(file, raw));
  }
  return hits;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = process.argv[2] ?? 'apps/mobile/src';
  const hits = scanDirectory(target);
  if (hits.length > 0) {
    console.error(`[GATE-C FAIL] Zero-Developer-Chrome 위반 ${hits.length}건 발견:`);
    for (const h of hits) console.error(`  - ${h.file}:${h.line} [${h.id}] ${h.msg} | ${h.sample}`);
    process.exit(1);
  }
  console.log(`[GATE-C PASS] Zero-Developer-Chrome 0건 확인 (${target})`);
}
