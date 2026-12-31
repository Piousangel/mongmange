// MIDS v1.2 Static Design Drift Scanner (Hardened — Depth-Aware + Helper/Alias Tracking + Multiline Ternary/Delay Guards).
// Automatically detects 4 core design/motion drift rules across MIDS-adopted consumer files:
//   1) RAW_COLOR_LITERAL / LEGACY_PALETTE_DRIFT: hardcoded #RGB/#RRGGBB/rgb/rgba/hsl/hsla/oklch/oklab
//      or legacy palette refs outside midsTokens.ts.
//   2) MAGIC_DURATION_EASING: raw numeric `duration: <N>` (direct, parens/unary, single- or multi-line ternary),
//      raw `Animated.delay(<N>)` (direct, ternary, or numeric offset), or raw `Easing.bezier(...)`.
//   3) ILLEGAL_RN_BORDER_MIX: combining `borderWidth` + directional border width (`borderBottomWidth`/Top/Left/Right)
//      + `borderRadius` in the same React Native style object, even when nested objects (`shadowOffset`, `transform`) coexist.
//   4) UNSAFE_NATIVE_DRIVER_PROP: pairing `useNativeDriver: true` (direct, nested `toValue: { x, y }`,
//      `toMidsAnimatedSpringConfig(...)`, or aliased `.interpolate(...)`) with non-native layout/paint properties.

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
const RAW_COLOR_FN_RE = /['"`][^'"`]*\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\s*\(/g;
const LEGACY_PALETTE_RE =
  /\b(?:PHASE1_PALETTE|PHASE1_BRANCH_COLORS|PHASE2_PALETTE|MONG_COLORS|STAMP_VERMILION_HEX)\b|\bINK_STONE_CATALOG\s*(?:\[[^\]]+\]|\.\w+)\s*\.\s*inkHex\b/g;
const BARE_NUM_EXPR_RE = /^\(*\s*[+-]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?\s*\)*$/;
const TERNARY_LEFT_NUM_RE = /\?\s*\(*\s*[+-]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?\s*\)*\s*:/;
const TERNARY_RIGHT_NUM_RE =
  /\?[\s\S]*?:\s*\(*\s*[+-]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?\s*\)*(?=\s*(?:$|[),};]))/;
const ARITH_TRAILING_NUM_RE = /[+-]\s*\(*\s*\d+(?:\.\d+)?\s*\)*(?=\s*(?:$|[),};+-]))/;
const ARITH_LEADING_NUM_RE = /(?:^|[(?:,\s])\s*\d+(?:\.\d+)?\s*\)*\s*[+-]/;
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

interface ObjectOwnBlock {
  readonly start: number;
  readonly end: number;
  readonly ownBody: string;
}

/**
 * Masks nested `{ ... }` and `[ ... ]` sub-expressions inside an object literal body
 * so only direct (depth-0) properties of that object are examined (defeats shadowOffset/transform bypass).
 */
function maskNestedStructures(body: string): string {
  let out = '';
  let depth = 0;
  let quote: string | null = null;

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i]!;
    if (quote) {
      out += depth === 0 ? ch : ' ';
      if (ch === '\\') {
        i += 1;
        out += depth === 0 ? (body[i] ?? '') : ' ';
        continue;
      }
      if (ch === quote || (ch === '\n' && quote !== '`')) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      out += depth === 0 ? ch : ' ';
      continue;
    }
    if (ch === '{' || ch === '[') {
      depth += 1;
      out += ' ';
      continue;
    }
    if (ch === '}' || ch === ']') {
      depth = Math.max(0, depth - 1);
      out += ' ';
      continue;
    }
    out += depth === 0 ? ch : ch === '\n' ? '\n' : ' ';
  }
  return out;
}

/** Extracts EVERY `{ ... }` brace block with its direct-property `ownBody` (nested blocks masked). */
function extractObjectOwnBlocks(code: string): readonly ObjectOwnBlock[] {
  const blocks: ObjectOwnBlock[] = [];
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
      const rawBody = code.slice(start + 1, i);
      blocks.push({ start, end: i, ownBody: maskNestedStructures(rawBody) });
    }
  }
  return blocks;
}

/** Finds matching closing delimiter `closeCh` from `openIdx` respecting strings and nesting. */
function findBalancedEnd(code: string, openIdx: number, openCh: string, closeCh: string): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIdx; i < code.length; i += 1) {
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
    if (ch === openCh) depth += 1;
    else if (ch === closeCh) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function addVarWithBase(vars: Set<string>, expr: string): void {
  const trimmed = expr.trim();
  if (!trimmed) return;
  vars.add(trimmed);
  const baseIdent = trimmed.split('.')[0];
  if (baseIdent) vars.add(baseIdent);
}

function extractNativeDrivenAnimatedVars(code: string): ReadonlySet<string> {
  const vars = new Set<string>();

  // 1) Collect config variables created via toMidsAnimatedSpringConfig(...) (always pins useNativeDriver: true)
  const nativeConfigVars = new Set<string>();
  const cfgVarRe = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*toMidsAnimatedSpringConfig\s*\(/g;
  for (const m of code.matchAll(cfgVarRe)) {
    if (m[1]) nativeConfigVars.add(m[1]);
  }

  // 2) Scan every Animated.(timing|spring|decay)(target, secondArg) with balanced parentheses
  const callHeadRe = /Animated\.(?:timing|spring|decay)\s*\(/g;
  for (const m of code.matchAll(callHeadRe)) {
    const openParen = (m.index ?? 0) + m[0].length - 1;
    const closeParen = findBalancedEnd(code, openParen, '(', ')');
    if (closeParen < 0) continue;
    const argsStr = code.slice(openParen + 1, closeParen);

    // Split top-level first comma between target and config
    let commaIdx = -1;
    let d = 0;
    let q: string | null = null;
    for (let i = 0; i < argsStr.length; i += 1) {
      const ch = argsStr[i]!;
      if (q) {
        if (ch === '\\') {
          i += 1;
          continue;
        }
        if (ch === q || (ch === '\n' && q !== '`')) q = null;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        q = ch;
        continue;
      }
      if (ch === '(' || ch === '{' || ch === '[') d += 1;
      else if (ch === ')' || ch === '}' || ch === ']') d = Math.max(0, d - 1);
      else if (ch === ',' && d === 0) {
        commaIdx = i;
        break;
      }
    }
    if (commaIdx < 0) continue;

    const targetExpr = argsStr.slice(0, commaIdx).trim();
    const configExpr = argsStr.slice(commaIdx + 1).trim();

    const usesNativeDriverLiteral = /\buseNativeDriver\s*:\s*true\b/.test(configExpr);
    const usesMidsSpringHelper = /\btoMidsAnimatedSpringConfig\s*\(/.test(configExpr);
    const usesNativeConfigVar = nativeConfigVars.has(configExpr.split(/[,\s)]/)[0] ?? '');

    if (usesNativeDriverLiteral || usesMidsSpringHelper || usesNativeConfigVar) {
      addVarWithBase(vars, targetExpr);
    }
  }

  // 3) Propagate aliases & .interpolate(...) bindings (up to 3 hops)
  const aliasRe = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([A-Za-z_$][\w$.]*)(?:\s*\.\s*interpolate\s*\(|(?=\s*[;,\n]))/g;
  for (let pass = 0; pass < 3; pass += 1) {
    let added = false;
    for (const m of code.matchAll(aliasRe)) {
      const aliasName = m[1]!;
      const sourceExpr = m[2]!;
      const sourceRoot = sourceExpr.split('.')[0] ?? '';
      if ((vars.has(sourceExpr) || vars.has(sourceRoot)) && !vars.has(aliasName)) {
        vars.add(aliasName);
        added = true;
      }
    }
    if (!added) break;
  }

  return vars;
}

/** Extracts balanced value expression following `duration:` up to top-level `,`, `}`, or `;`. */
function extractBalancedPropertyExpr(code: string, startIdx: number): string {
  let depth = 0;
  let quote: string | null = null;
  for (let i = startIdx; i < code.length; i += 1) {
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
    if (ch === '(' || ch === '{' || ch === '[') {
      depth += 1;
    } else if (ch === ')' || ch === '}' || ch === ']') {
      if (depth === 0) return code.slice(startIdx, i);
      depth -= 1;
    } else if ((ch === ',' || ch === ';') && depth === 0) {
      return code.slice(startIdx, i);
    }
  }
  return code.slice(startIdx);
}

/** Scans `duration:` properties (direct, single-line & multi-line ternary) and `Animated.delay(...)` literals. */
function scanMagicDurationAndDelay(file: string, code: string, violations: MidsDriftViolation[]): void {
  const durationKeyRe = /\bduration\s*:/g;
  for (const m of code.matchAll(durationKeyRe)) {
    const keyIdx = m.index ?? 0;
    const valStart = keyIdx + m[0].length;
    const rawExpr = extractBalancedPropertyExpr(code, valStart);
    const expr = rawExpr.trim();
    if (!expr) continue;

    if (
      BARE_NUM_EXPR_RE.test(expr) ||
      TERNARY_LEFT_NUM_RE.test(expr) ||
      TERNARY_RIGHT_NUM_RE.test(expr) ||
      ARITH_TRAILING_NUM_RE.test(expr) ||
      ARITH_LEADING_NUM_RE.test(expr)
    ) {
      violations.push({
        rule: 'MAGIC_DURATION_EASING',
        file,
        line: lineOfIndex(code, keyIdx),
        snippet: `duration: ${expr.replace(/\s+/g, ' ').slice(0, 88)}`,
      });
    }
  }

  const delayCallRe = /\bAnimated\s*\.\s*delay\s*\(/g;
  for (const m of code.matchAll(delayCallRe)) {
    const callIdx = m.index ?? 0;
    const openParen = callIdx + m[0].length - 1;
    const closeParen = findBalancedEnd(code, openParen, '(', ')');
    if (closeParen < 0) continue;
    const argExpr = code.slice(openParen + 1, closeParen).trim();
    if (!argExpr) continue;

    if (
      BARE_NUM_EXPR_RE.test(argExpr) ||
      TERNARY_LEFT_NUM_RE.test(argExpr) ||
      TERNARY_RIGHT_NUM_RE.test(argExpr) ||
      ARITH_TRAILING_NUM_RE.test(argExpr) ||
      ARITH_LEADING_NUM_RE.test(argExpr)
    ) {
      violations.push({
        rule: 'MAGIC_DURATION_EASING',
        file,
        line: lineOfIndex(code, callIdx),
        snippet: `Animated.delay(${argExpr.replace(/\s+/g, ' ').slice(0, 72)})`,
      });
    }
  }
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

  // Rule 1: Raw hex / rgb(a) / hsl(a) / oklch / oklab color literals & legacy non-MIDS palette drift
  if (!allowColorTokens) {
    for (const m of code.matchAll(RAW_HEX_RE)) {
      violations.push({
        rule: 'RAW_COLOR_LITERAL',
        file,
        line: lineOfIndex(code, m.index ?? 0),
        snippet: m[0].trim(),
      });
    }
    for (const m of code.matchAll(RAW_COLOR_FN_RE)) {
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

  // Rule 2: Magic numeric duration literals (direct, single/multi-line ternary), Animated.delay literals, & raw Easing.bezier
  scanMagicDurationAndDelay(file, code, violations);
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

  // Rule 3: Illegal React Native mixed borderWidth + directional border width + borderRadius (depth-aware)
  const objectBlocks = extractObjectOwnBlocks(code);
  for (const block of objectBlocks) {
    if (
      BORDER_WIDTH_RE.test(block.ownBody) &&
      DIRECTIONAL_BORDER_RE.test(block.ownBody) &&
      BORDER_RADIUS_RE.test(block.ownBody)
    ) {
      violations.push({
        rule: 'ILLEGAL_RN_BORDER_MIX',
        file,
        line: lineOfIndex(code, block.start),
        snippet: block.ownBody.replace(/\s+/g, ' ').trim().slice(0, 96),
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
  for (const block of objectBlocks) {
    if (!/\buseNativeDriver\s*:\s*true\b/.test(block.ownBody)) continue;
    const inlineUnsafeRe = new RegExp(`\\b(${NON_NATIVE_PROP_PATTERN})\\s*:`);
    const hit = inlineUnsafeRe.exec(block.ownBody);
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
