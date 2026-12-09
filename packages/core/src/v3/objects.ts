// 사물 48종 이음·배치·금지 소재(DS-1 objects48 README 7·8절, 블라인드 3차 통과 — 위험 H·M 0).
// 말결 → 사물 이음 표는 **사물 → 말결**(README 7절 '현재 48종 (v3)')을 원본 데이터로 두고, 말결 → 사물은 거기서 센다(한쪽만 고칠 수 없게).
// 오늘의 사물 = 그날 쓴 한 마디의 말결에서 고른다(저장된 말결·카드 시드뿐 — 세이브 칸 0, 같은 입력 = 같은 사물).
// 사물 0인 날: 애도 말결(GRIEF_SENSES — 사람·관계·반려·아기)뿐. 부르기·모르는 말·말 없음은 아래 중립 풀.
// **사물 0 밤은 없다(애도 날 제외)** — 정서 안전이 반복 규칙보다 우선(QA-1 M-2, 슬랙 팀 결정). 말에서 나온 사물이 규칙(같은 사물 ≤ 2·과일 ≤ 2)에 막히거나
// 후보가 없거나(고요 = 위기 날 저장값·곁 대답·평범한 고요 날, 부르기·모르는 말·말 없음) 하면 **중립 풀**(NEUTRAL_POOL_IDS)에서 카드 시드로 고른다.
// 위기 날도 같은 경로라 평범한 고요 날과 구분되지 않는다(위기 정보는 이 모듈에 들어오지 않는다).
// 배치 규칙(d-decision README 102행 + 판정단 '제사 과일' L 모니터링 권고): 한 두루마리(28밤)·이레 그림(7밤) 한 화면에 같은 사물 최대 2번,
// 둥근 과일·견과 계열은 최대 2개(말에서 나온 사물에만). 규칙이 막으면 중립 풀로 넘긴다(사물 0 밤 없음).
import { isGriefSense } from './grief';
import { SENSE_IDS, STILL_SENSE } from './lexicon';
export { SENSE_IDS } from './lexicon';

/** 사물 판 에셋 폴더 번호(`apps/mobile/assets/motifs/r2/`). 옛 꿈 모티프 판(DREAM_ART_REV)과 따로 센다 */
export const OBJECT_ART_ROUND = 2;

/** 사물 id → 이어진 말결(README 7절 '현재 48종 (v3)' 순서·이음 그대로. 같은 말결 안 후보 순서 = 이 줄 순서) */
export const OBJECT_SENSES: Readonly<Record<string, readonly string[]>> = {
  'persimmon': ['home.in.sweet', 'days.in.time', 'bright.in.joy'], // 감
  'kite': ['bright.in.flutter', 'bright.in.pride', 'days.out.play', 'nature.out.sky', 'spiky.out.irritated'], // 연
  'umbrella': ['warm.out.relief', 'spiky.in.worry', 'low.out.hurt', 'nature.in.rain', 'kin.in.beloved'], // 우산
  'lunchbox': ['home.in.meal', 'days.out.outing', 'days.in.study', 'days.in.work', 'kin.in.family'], // 도시락
  'raincloud': ['low.in.sad', 'nature.in.rain', 'low.in.weary', 'nature.out.sky'], // 비구름
  'quilt': ['warm.in.languid', 'warm.in.sleepy', 'low.in.weary', 'home.out.house', 'kin.out.baby'], // 이불
  'leaf': ['warm.in.still', 'nature.in.plant', 'low.in.bored', 'warm.out.relief', 'days.in.time'], // 나뭇잎
  'kettle': ['spiky.out.angry', 'home.in.drink', 'home.in.meal', 'spiky.out.wronged'], // 주전자
  'lamp-door': ['spiky.in.worry', 'bright.out.welcome', 'kin.in.family', 'spiky.in.scared'], // 창문
  'paper-crane': ['bright.out.glee', 'kin.in.friend', 'kin.out.wing', 'bright.in.flutter'], // 종이학
  'scarf': ['nature.in.snow', 'home.out.wear', 'low.out.longing', 'kin.in.family'], // 목도리
  'hand-fan': ['nature.out.sea', 'spiky.in.stuffy', 'days.in.time', 'days.out.outing'], // 부채
  'yarn-ball': ['kin.out.furry', 'warm.in.languid', 'low.in.bored', 'warm.out.tender'], // 털실뭉치
  'pinwheel': ['spiky.out.irritated', 'spiky.out.angry', 'days.out.play', 'days.out.song'], // 바람개비
  'sprout': ['bright.in.joy', 'nature.in.plant', 'home.in.sweet'], // 새싹
  'pillow': ['warm.in.sleepy', 'home.out.house', 'warm.in.languid', 'spiky.in.scared'], // 베개
  'teacup': ['warm.in.still', 'home.in.meal', 'home.in.drink', 'home.in.sweet'], // 찻잔
  'mittens': ['nature.in.snow', 'kin.in.beloved', 'home.out.wear', 'kin.in.friend'], // 벙어리장갑
  'crescent': ['warm.in.sleepy', 'nature.out.night'], // 초승달
  'hanok-house': ['home.out.house', 'kin.in.family', 'warm.out.relief'], // 작은 집
  'signpost': ['spiky.out.wronged', 'days.in.work', 'days.out.outing', 'days.in.study'], // 이정표
  'bell': ['bright.out.welcome', 'days.out.song', 'low.out.lonely', 'nature.out.sky'], // 풍경
  'shell': ['nature.out.sea', 'low.in.bored', 'low.out.longing'], // 조개껍데기
  'wheat': ['bright.in.pride', 'days.in.time', 'home.in.meal'], // 보리 이삭
  'tulip': ['nature.in.plant', 'kin.in.beloved', 'bright.in.joy', 'bright.out.welcome'], // 꽃 한 송이
  'feather': ['kin.out.wing', 'nature.out.sky', 'warm.in.languid'], // 깃털
  'top': ['days.out.play', 'bright.out.glee', 'bright.out.laugh'], // 팽이
  'comb': ['home.out.wear', 'warm.out.tender', 'home.out.house'], // 참빗
  'watermelon': ['bright.out.laugh', 'nature.out.sea', 'home.in.sweet'], // 수박 조각
  'sweet-potato': ['home.in.sweet', 'home.in.meal', 'kin.in.family'], // 군고구마
  'straw-hat': ['days.out.outing', 'nature.out.sea', 'home.out.wear', 'days.in.work'], // 밀짚모자
  'flute': ['days.out.song', 'bright.out.glee'], // 피리
  'star': ['nature.out.night', 'bright.in.flutter', 'bright.in.pride'], // 별 오림
  'book': ['days.in.study', 'kin.out.baby', 'home.out.thing'], // 책
  'broom': ['days.in.work', 'home.out.house', 'days.in.time', 'warm.in.still'], // 빗자루
  'watering-can': ['nature.in.plant', 'days.in.work', 'nature.in.rain', 'warm.in.still'], // 물뿌리개
  'basket': ['home.out.house', 'days.in.work', 'home.in.meal'], // 소쿠리
  'snowflake': ['nature.in.snow', 'warm.in.still'], // 눈 결정
  'pumpkin': ['home.in.meal', 'home.in.sweet', 'kin.in.family'], // 호박
  'stool': ['warm.in.still', 'days.in.work', 'home.out.house'], // 작은 걸상
  'tangerine': ['home.in.sweet', 'bright.in.joy', 'bright.out.welcome', 'bright.out.laugh'], // 귤
  'roast-chestnuts': ['home.in.sweet', 'kin.in.family', 'days.in.time', 'warm.out.tender'], // 군밤
  'pinecone': ['nature.in.plant', 'warm.in.still', 'days.in.time', 'nature.in.snow'], // 솔방울
  'acorn': ['home.in.sweet', 'days.in.time', 'warm.in.still', 'low.in.bored'], // 도토리
  'steamed-bun': ['home.in.meal', 'home.in.sweet', 'bright.out.laugh', 'kin.in.family', 'warm.out.tender'], // 찐빵
  'beanie': ['home.out.wear', 'nature.in.snow', 'kin.in.friend', 'warm.out.tender'], // 털모자
  'ball': ['days.out.play', 'kin.in.friend', 'bright.out.glee', 'bright.out.laugh', 'bright.in.pride'], // 공
  'letter-plain': ['bright.out.welcome', 'warm.out.thanks', 'low.out.longing', 'low.out.hurt', 'home.out.thing'], // 편지(끈 없음)
}; // prettier-ignore

/** 에셋 48종 전부(그림 파일 목록 기준 — 풀 제외와 상관없다) */
export const OBJECT_IDS: readonly string[] = Object.keys(OBJECT_SENSES);

/**
 * 1.0 풀에서 거르는 사물(QA-3 2026-12-08 검수). 에셋·OBJECT_SENSES(README 원본)은 그대로 두고 풀·선택에서만 뺀다. **이 한 곳에서 관리** —
 * 감: 12-03 결정 '47종'의 미반영분(제사 과일 L·몽망이 머리 감과 겹침). 팽이: 줄 달린 그림이라 뺐다가 줄 없는 판으로 교체(K4, 2026-12-08)해 복귀했다 — 같은 날 판이라 OBJECT_RULES_REV는 그대로
 */
// kite: K4 교체 그림(사각 틀)이 64px에서 연보다 창문으로 읽힘 — 창문 = 투신 연상(K4 lamp-door와 같은 사유). 연다운 그림이 나오면 복귀
export const EXCLUDED_OBJECT_IDS_1_0: readonly string[] = ['persimmon', 'kite'];

/**
 * 위기 인접 말결에서 빼는 이음(날 제외가 아니라 이음 제외 — 위기 정보가 이 모듈에 들어오지 않는 M2 설계를 지키는 방식).
 * 사물 id → 풀에서 이어지지 않는 말결. 원본(OBJECT_SENSES)은 README와 같게 둔다
 */
export const WITHHELD_OBJECT_LINKS: Readonly<Record<string, readonly string[]>> = {
  'letter-plain': ['low.out.longing', 'low.out.hurt'],
  'scarf': ['low.out.longing'],
  'shell': ['low.out.longing'],
  'lamp-door': ['spiky.in.worry', 'spiky.in.scared'],
};

/**
 * 말에서 나온 사물 없이 곧장 중립 풀로 가는 말결(팀 결정 0000d14: 그리움은 애도가 아니라 중립 풀 — 애도 판정 grief.ts는 그대로 '아님').
 * 고요(STILL_SENSE)와 같은 경로라 위기 날과 구분되지 않는다. 이음 표에서는 이 말결이 비어 있다
 */
export const NEUTRAL_ONLY_SENSES: readonly string[] = ['low.out.longing'];

/** 1.0 풀 사물 id(= OBJECT_IDS − 제외) */
export const OBJECT_POOL_IDS: readonly string[] = OBJECT_IDS.filter((id) => !EXCLUDED_OBJECT_IDS_1_0.includes(id));

/** 1.0 풀 이음 표: 사물 → 말결(제외 사물 없음, 빼는 이음 없음). 말결 → 사물은 여기서 센다 */
export const OBJECT_POOL_SENSES: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  OBJECT_POOL_IDS.map((id) => [id, OBJECT_SENSES[id]!.filter((s) => !(WITHHELD_OBJECT_LINKS[id] ?? []).includes(s))]),
);

/** 말결 → 사물 후보(풀 이음 표 순서). 애도 말결 밖 말결 전부에 하나 이상(시험) */
export const SENSE_OBJECTS: Readonly<Record<string, readonly string[]>> = (() => {
  const m: Record<string, string[]> = {};
  for (const s of SENSE_IDS) m[s] = [];
  for (const id of OBJECT_POOL_IDS) for (const s of OBJECT_POOL_SENSES[id]!) m[s]!.push(id);
  return m;
})();

/**
 * 중립 풀(최종 48종 안의 밝고 가만한 생활 소품 4종 — 위기 날에도 나오므로 판정단이 '수의·병상'으로 읽은 이불, '마지막 잎새' 연상이 있는 나뭇잎은 뺐다. 나뭇잎은 일반 사물로만).
 * 이별·밤·물 계열은 넣지 않는다. 규칙: 직전 밤과 같은 사물 금지, 두루마리 각 ≤ NEUTRAL_MAX_PER_SCROLL, 넘치면 가장 덜 쓴 풀 사물을 되풀이한다(사물 0보다 반복이 낫다)
 */
export const NEUTRAL_POOL_IDS: readonly string[] = ['teacup', 'sprout', 'hanok-house', 'beanie'];
/** 같은 말 = 옛 이름(고요 풀) */
export const STILL_POOL_IDS = NEUTRAL_POOL_IDS;
export const NEUTRAL_MAX_PER_SCROLL = 4;
/**
 * 규칙 판 번호(이음 표 순서·풀·한도 중 하나라도 바꾸면 올린다). 규칙 연쇄라 바꾸면 이미 받은 카드의 사물이 바뀔 수 있다 —
 * 바꿀 때 DECISIONS에 '지난 카드 사물 바뀜'을 적는다(QA-1 L-4). 세이브에는 싣지 않는다(카드 사물은 저장된 말결·시드로 다시 센다).
 * 2: 감·팽이 제외 + 위기 인접 이음 제거 + 그리움 말결 중립 풀행(2026-12-08). 지금은 표시용 — 카드가 판을 저장하지 않아 옛 규칙 재생 분기는 없다(conceptV3 켜기 전에 정할 일)
 */
export const OBJECT_RULES_REV = 2;

/** 둥근 과일·견과 계열(판정단 '제사 과일' L): 한 화면에 최대 OBJECT_MAX_FRUIT개 */
export const ROUND_FRUIT_IDS: readonly string[] = ['persimmon', 'tangerine', 'roast-chestnuts', 'acorn', 'watermelon', 'sweet-potato', 'pumpkin'];
export const isRoundFruit = (id: string): boolean => ROUND_FRUIT_IDS.includes(id);

export const OBJECT_MAX_SAME = 2;
export const OBJECT_MAX_FRUIT = 2;
/** 이레 그림 한 장 = 7밤. 두루마리 = 28밤(카드 전체) */
export const OBJECT_IRE_NIGHTS = 7;

/**
 * 금지 소재(README 8절 + 앞선 판정). 사물 id와 낱말 둘 다 둔다 — 이음 표(OBJECT_SENSES)에 하나라도 걸리면 시험이 실패한다.
 * 원칙: 애도·장례·제사·자해·실종·이별·영아 상실을 떠올리는 소재는 말이 어디에 이어져도 그리지 않는다.
 */
export const FORBIDDEN_OBJECT_IDS: readonly string[] = [
  // 1차(v2로 교체): 제사 술잔·영아 상실·굿·상여·자해·모래시계 연상
  'teacup-two', 'rattle', 'star-mobile', 'drum', 'thread-needle', 'hourglass',
  // 2차(v3로 교체): 끈·매듭·밧줄·'끈·실이 길게 늘어지거나 감긴 모양'(둥근 털실뭉치는 해당 없음 — 12-02 팀 결정), 신발 한 짝·한 쌍, 제기·엽전, 해바라기·국화
  'rope-knot', 'tangled-thread', 'single-shoe', 'gomusin-pair', 'jegi', 'yeopjeon', 'kite-reel', 'sunflower', 'chrysanthemum', 'yellow-big-flower',
  // 앞서 금지: 흰 항아리·흰 종이 등·유등·불꽃·물가·봉분·돌 무더기·쌓은 것·조약돌
  'white-jar', 'white-paper-lantern', 'lantern', 'candle', 'flame', 'boat', 'paper-boat', 'sea-scene', 'shore', 'grave-mound', 'stone-pile', 'stepping-stones', 'pebble', 'snowman', 'stone-tower',
  // 애도·장례 연상: 꽃다발·밥그릇+수저·빈 의자·손 모양·쟁반·상 차림
  'bouquet', 'rice-bowl-spoon', 'empty-chair', 'window-hand', 'palm', 'hand', 'tray', 'offering-table', 'pin', 'pincushion',
];
/** id에 이 낱말이 들어 있으면 금지(새 사물을 들일 때 철자만 달리 해서 지나가지 못하게) */
export const FORBIDDEN_OBJECT_WORDS: readonly string[] = ['rope', 'knot', 'shoe', 'lantern', 'candle', 'flame', 'boat', 'grave', 'pebble', 'bouquet', 'hourglass', 'chrysanthemum', 'sunflower', 'jegi', 'coin', 'tray', 'offering', 'pincushion', 'needle', 'rattle', 'mobile', 'stone-pile'];

/**
 * 말결 → 사물 후보. 빈 배열 = 말에서 나온 사물 없음(애도 말결 — 사람·관계·반려·아기 — 이거나 부르기·모르는 말·말 없음, 뒤의 셋은 배정기가 중립 풀로 채운다).
 * 고요 = 중립 풀(위기 날과 같은 경로).
 * 애매한 말결(이 빌드가 모르는 kin 하위 결)도 애도 쪽으로 기울여 0이다
 */
export function objectCandidates(sense: string | null): readonly string[] {
  if (sense === STILL_SENSE || (sense !== null && NEUTRAL_ONLY_SENSES.includes(sense))) return NEUTRAL_POOL_IDS;
  if (sense === null || isGriefSense(sense)) return [];
  return SENSE_OBJECTS[sense] ?? [];
}

/** 시드 → 후보 안 시작 자리(결정론). 시드는 32비트로 접는다 */
const startOf = (seed: number, n: number): number => {
  let h = (seed ^ 0x6f626a31) >>> 0; // 32비트 섞기(murmur3 마무리)
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) % n;
};

/**
 * 말결 + 시드 → 사물 하나(결정론). 시작 자리에서 후보를 돌며 blocked가 아닌 첫 사물, 없으면 null.
 * 같은 말결에 사물이 여럿이면 시드가 고른다(같은 날은 늘 같은 사물)
 */
export function pickObject(sense: string | null, seed: number, blocked?: (id: string) => boolean): string | null {
  const c = objectCandidates(sense);
  if (c.length === 0) return null;
  const s0 = startOf(seed, c.length);
  for (let i = 0; i < c.length; i++) {
    const id = c[(s0 + i) % c.length]!;
    if (!blocked?.(id)) return id;
  }
  return null;
}

export interface ObjectDay {
  night: number;
  /** 그날 쓴 말의 저장 말결(없으면 null) */
  sense: string | null;
  /** 카드 시드(night·flowSeed에서 센 값) */
  seed: number;
  /** 애도 날이면 말결과 상관없이 사물 0 */
  grief?: boolean;
  /**
   * 이미 고정된 배정(C7 켜기 조건 9 — 카드가 만들어질 때 저장한 사물). 있으면 규칙으로 다시 고르지 않고 그 값을 그대로 돌려주며
   * 뒤 카드의 사슬 상태(직전 사물·같은 사물 횟수·풀 횟수)만 그 값으로 이어 센다
   */
  fixed?: ObjectPick;
}

/** 한 밤의 배정: id(애도 날 = null)와 중립 풀에서 왔는가 */
export interface ObjectPick {
  id: string | null;
  pool: boolean;
}

/**
 * 밤 순서대로 한 장씩 사물을 정하는 배정기(두루마리·이레 그림 배치 규칙). 반드시 night 오름차순으로 부른다.
 * 1) 애도 날(grief 표시 또는 애도 말결) = 사물 0 — **유일한 사물 0**
 * 2) 말에서 나온 사물(고요가 아닌 말결): 두루마리·이레 창 모두 같은 사물 ≤ OBJECT_MAX_SAME, 과일·견과 ≤ OBJECT_MAX_FRUIT(말에서 나온 횟수만 센다)
 * 3) 후보가 없거나(고요·부르기·모르는 말·말 없음) 규칙에 막히면 중립 풀: 직전 밤과 같은 사물 금지, 두루마리 각 ≤ NEUTRAL_MAX_PER_SCROLL,
 *    모두 넘치면 가장 덜 쓴 풀 사물(직전과 다른 것)을 되풀이한다. 풀 사물 사용 횟수에는 말에서 나온 사용도 합친다
 */
export function objectStepper(): (d: ObjectDay) => ObjectPick {
  const wordScroll = new Map<string, number>();
  const total = new Map<string, number>();
  let scrollFruit = 0;
  let prev: string | null = null;
  const ire = new Map<number, { same: Map<string, number>; fruit: number }>();
  return (d) => {
    if (d.fixed ? d.fixed.id === null : d.grief || isGriefSense(d.sense)) {
      prev = null;
      return { id: null, pool: false };
    }
    const w = Math.floor((Math.max(1, d.night) - 1) / OBJECT_IRE_NIGHTS);
    let win = ire.get(w);
    if (!win) ire.set(w, (win = { same: new Map(), fruit: 0 }));
    if (d.fixed) {
      // 고정된 사물: 규칙 판이 바뀌었어도 그대로. 사슬 상태만 말에서 나온 사물이면 말 몫으로, 풀이면 풀 몫으로 센다
      const f = d.fixed;
      if (!f.pool) {
        wordScroll.set(f.id!, (wordScroll.get(f.id!) ?? 0) + 1);
        win.same.set(f.id!, (win.same.get(f.id!) ?? 0) + 1);
        if (isRoundFruit(f.id!)) {
          scrollFruit++;
          win.fruit++;
        }
      }
      total.set(f.id!, (total.get(f.id!) ?? 0) + 1);
      prev = f.id;
      return { id: f.id, pool: f.pool };
    }
    const blocked = (id: string): boolean =>
      (wordScroll.get(id) ?? 0) >= OBJECT_MAX_SAME ||
      (win!.same.get(id) ?? 0) >= OBJECT_MAX_SAME ||
      (isRoundFruit(id) && (scrollFruit >= OBJECT_MAX_FRUIT || win!.fruit >= OBJECT_MAX_FRUIT));
    let id = d.sense === STILL_SENSE || (d.sense !== null && NEUTRAL_ONLY_SENSES.includes(d.sense)) ? null : pickObject(d.sense, d.seed, blocked);
    const pool = id === null;
    if (id) {
      wordScroll.set(id, (wordScroll.get(id) ?? 0) + 1);
      win.same.set(id, (win.same.get(id) ?? 0) + 1);
      if (isRoundFruit(id)) {
        scrollFruit++;
        win.fruit++;
      }
    } else {
      const fresh = NEUTRAL_POOL_IDS.filter((x) => x !== prev);
      const under = fresh.filter((x) => (total.get(x) ?? 0) < NEUTRAL_MAX_PER_SCROLL);
      const from = under.length > 0 ? under : fresh;
      const best = Math.min(...from.map((x) => total.get(x) ?? 0));
      id = pickObject(STILL_SENSE, d.seed, (x) => !from.includes(x) || (total.get(x) ?? 0) !== best);
    }
    if (id) total.set(id, (total.get(id) ?? 0) + 1);
    prev = id;
    return { id, pool };
  };
}

/** 배정기(id만) — 카드 차림 사슬이 쓴다 */
export function objectAssigner(): (d: ObjectDay) => string | null {
  const step = objectStepper();
  return (d) => step(d).id;
}

/** 여러 밤을 한 번에(night 순으로 센다 — 입력 순서와 무관). night → 사물 id | null */
export function assignObjects(days: readonly ObjectDay[]): Map<number, string | null> {
  const next = objectAssigner();
  const m = new Map<number, string | null>();
  for (const d of [...days].sort((a, b) => a.night - b.night)) m.set(d.night, next(d));
  return m;
}

/** 같음 + 풀에서 왔는지(시험·진단용) */
export function assignObjectsDetailed(days: readonly ObjectDay[]): Map<number, ObjectPick> {
  const next = objectStepper();
  const m = new Map<number, ObjectPick>();
  for (const d of [...days].sort((a, b) => a.night - b.night)) m.set(d.night, next(d));
  return m;
}
