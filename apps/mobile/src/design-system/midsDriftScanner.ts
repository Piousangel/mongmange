// MIDS v1.0 Static Design Drift Scanner.
// Automatically detects 4 core design/motion drift rules across MIDS-adopted consumer files:
//   1) RAW_COLOR_LITERAL / LEGACY_PALETTE_DRIFT: hardcoded #RGB/#RRGGBB/rgba(...) or legacy palette refs
//      outside midsTokens.ts.
//   2) MAGIC_DURATION_EASING: raw numeric `duration: <N>` literals or raw `Easing.bezier(...)` outside midsMotion.ts.
//   3) ILLEGAL_RN_BORDER_MIX: combining `borderWidth` + directional border width (`borderBottomWidth`/Top/Left/Right)
//      + `borderRadius` in the same React Native style object.
//   4) UNSAFE_NATIVE_DRIVER_PROP: pairing `useNativeDriver: true` with non-native layout/paint properties
//      (`backgroundColor`, `borderWidth`, `width`, `height`, `padding`, etc.).

export type MidsDriftRuleId =
  | 'RAW_COLOR_LITERAL'
  | 'LEGACY_PALETTE_DRIFT'
  | 'MAGIC_DURATION_EASING'
  | 'ILLEGAL_RN_BORDER_MIX'
  | 'UNSAFE_NATIVE_DRIVER_PROP';

export interface MidsDriftViolation {
  readonly rule: MidsDriftRuleId;
  readonly file: string;
  readonly line: number;
  readonly snippet: string;
}

export interface ScanMidsDriftOptions {
  readonly allowColorTokensFile?: boolean;
  readonly allowMotionTokensFile?: boolean;
  readonly checkLegacyPalette?: boolean;
}

const RAW_HEX_RE = /['"`]\s*#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\s*['"`]/g;
const RAW_RGBA_RE = /['"`][^'"`]*\brgba?\s*\(/g;
const LEGACY_PALETTE_RE = /\b(?:PHASE2_PALETTE|MONG_COLORS)\b/g;
const MAGIC_DURATION_RE = /\bduration\s*:\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?\b/g;
const RAW_BEZIER_RE = /\bEasing\s*\.\s*bezier\s*\(/g;

const DIRECTIONAL_BORDER_RE = /\bborder(?:Top|Bottom|Left|Right)Width\s*:/;
const BORDER_WIDTH_RE = /\bborderWidth\s*:/;
const BORDER_RADIUS_RE = /\bborder(?:TopLeft|TopRight|BottomLeft|BottomRight)?Radius\s*:/;

const NON_NATIVE_ANIMATED_PROPS = [
  'backgroundColor',
  'borderColor',
  'borderWidth',
  'borderTopWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderRightWidth',
  'width',
  'height',
  'padding',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'paddingHorizontal',
  'paddingVertical',
  'margin',
  'top',
  'left',
  'right',
  'bottom',
] as const;

const NON_NATIVE_PROP_PATTERN = NON_NATIVE_ANIMATED_PROPS.join('|');

/** Strips line and block comments while preserving line numbers and string contents. */
export function stripSourceComments(src: string): string {
  let out = '';
  let i = 0;
  let quote: string | null = null;
  while (i < src.length) {
    const ch = src[i]!;
    const next = src[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\') {
        out += next ?? '';
        i += 2;
        continue;
      }
      if (ch === quote || (ch === '\n' && quote !== '`')) {
        quote = null;
      }
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') {
        out += ' ';
        i += 1;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        out += src[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      out += '  ';
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function lineOfIndex(src: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < src.length; i += 1) {
    if (src[i] === '\n') line += 1;
  }
  return line;
}

interface LeafObjectBlock {
  readonly start: number;
  readonly end: number;
  readonly body: string;
}

/** Extracts leaf-level brace blocks (`{ ... }` containing no nested `{}`) for style object checks. */
function extractLeafObjectBlocks(code: string): readonly LeafObjectBlock[] {
  const blocks: LeafObjectBlock[] = [];
  const stack: number[] = [];
  let quote: string | null = null;

  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i]!;
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote || (ch === '\n' && quote !== '`')) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{') {
      stack.push(i);
    } else if (ch === '}' && stack.length > 0) {
      const start = stack.pop()!;
      const body = code.slice(start + 1, i);
      if (!body.includes('{')) {
        blocks.push({ start, end: i, body });
      }
    }
  }
  return blocks;
}

function extractNativeDrivenAnimatedVars(code: string): ReadonlySet<string> {
  const vars = new Set<string>();
  const callRe = /Animated\.(?:timing|spring|decay)\s*\(\s*([A-Za-z_$][\w$.]*)\s*,\s*\{([^}]*)\}/g;
  for (const m of code.matchAll(callRe)) {
    const targetExpr = m[1]!;
    const cfgBody = m[2]!;
    if (/\buseNativeDriver\s*:\s*true\b/.test(cfgBody)) {
      vars.add(targetExpr);
      const baseIdent = targetExpr.split('.')[0];
      if (baseIdent) vars.add(baseIdent);
    }
  }
  return vars;
}

/** Scans a single source string for all 4 MIDS design & motion drift categories. */
export function scanMidsDriftSource(
  file: string,
  rawSrc: string,
  options: ScanMidsDriftOptions = {},
): readonly MidsDriftViolation[] {
  const code = stripSourceComments(rawSrc);
  const violations: MidsDriftViolation[] = [];
  const allowColorTokens = Boolean(options.allowColorTokensFile);
  const allowMotionTokens = Boolean(options.allowMotionTokensFile);
  const checkLegacyPalette = options.checkLegacyPalette !== false;

  // Rule 1: Raw hex / rgba color literals & legacy non-MIDS palette drift
  if (!allowColorTokens) {
    for (const m of code.matchAll(RAW_HEX_RE)) {
      violations.push({
        rule: 'RAW_COLOR_LITERAL',
        file,
        line: lineOfIndex(code, m.index ?? 0),
        snippet: m[0].trim(),
      });
    }
    for (const m of code.matchAll(RAW_RGBA_RE)) {
      violations.push({
        rule: 'RAW_COLOR_LITERAL',
        file,
        line: lineOfIndex(code, m.index ?? 0),
        snippet: m[0].trim(),
      });
    }
    if (checkLegacyPalette) {
      for (const m of code.matchAll(LEGACY_PALETTE_RE)) {
        violations.push({
          rule: 'LEGACY_PALETTE_DRIFT',
          file,
          line: lineOfIndex(code, m.index ?? 0),
          snippet: m[0].trim(),
        });
      }
    }
  }

  // Rule 2: Magic numeric duration literals & raw Easing.bezier outside MIDS SSOT
  for (const m of code.matchAll(MAGIC_DURATION_RE)) {
    violations.push({
      rule: 'MAGIC_DURATION_EASING',
      file,
      line: lineOfIndex(code, m.index ?? 0),
      snippet: m[0].trim(),
    });
  }
  if (!allowMotionTokens) {
    for (const m of code.matchAll(RAW_BEZIER_RE)) {
      violations.push({
        rule: 'MAGIC_DURATION_EASING',
        file,
        line: lineOfIndex(code, m.index ?? 0),
        snippet: m[0].trim(),
      });
    }
  }

  // Rule 3: Illegal React Native mixed borderWidth + directional border width + borderRadius
  const leafBlocks = extractLeafObjectBlocks(code);
  for (const block of leafBlocks) {
    if (
      BORDER_WIDTH_RE.test(block.body) &&
      DIRECTIONAL_BORDER_RE.test(block.body) &&
      BORDER_RADIUS_RE.test(block.body)
    ) {
      violations.push({
        rule: 'ILLEGAL_RN_BORDER_MIX',
        file,
        line: lineOfIndex(code, block.start),
        snippet: block.body.replace(/\s+/g, ' ').trim().slice(0, 96),
      });
    }
  }

  // Rule 4: useNativeDriver: true paired with non-native layout/paint properties
  const nativeDrivenVars = extractNativeDrivenAnimatedVars(code);
  if (nativeDrivenVars.size > 0) {
    const bindingRe = new RegExp(
      `\\b(${NON_NATIVE_PROP_PATTERN})\\s*:\\s*([A-Za-z_$][\\w$.]*)`,
      'g',
    );
    for (const m of code.matchAll(bindingRe)) {
      const propName = m[1]!;
      const expr = m[2]!;
      const baseExpr = expr.replace(/\.interpolate$/, '');
      const rootIdent = baseExpr.split('.')[0] ?? '';
      if (nativeDrivenVars.has(baseExpr) || nativeDrivenVars.has(rootIdent)) {
        violations.push({
          rule: 'UNSAFE_NATIVE_DRIVER_PROP',
          file,
          line: lineOfIndex(code, m.index ?? 0),
          snippet: `${propName}: ${expr} (useNativeDriver: true)`,
        });
      }
    }
  }

  // Also catch inline objects combining useNativeDriver: true and explicit non-native property keys
  for (const block of leafBlocks) {
    if (!/\buseNativeDriver\s*:\s*true\b/.test(block.body)) continue;
    const inlineUnsafeRe = new RegExp(`\\b(${NON_NATIVE_PROP_PATTERN})\\s*:`);
    const hit = inlineUnsafeRe.exec(block.body);
    if (hit) {
      violations.push({
        rule: 'UNSAFE_NATIVE_DRIVER_PROP',
        file,
        line: lineOfIndex(code, block.start),
        snippet: `${hit[1]} with useNativeDriver: true`,
      });
    }
  }

  return violations;
}
