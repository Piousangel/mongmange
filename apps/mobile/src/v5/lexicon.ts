// v5.0 Easy Everyday Korean Lexicon (re-exported from centralized src/i18n/v5Copy.ts)
import {
  BANNED_OBSCURE_HANJA_TERMS,
  HANOK_LEXICON,
  LEGACY_TERM_REPLACEMENTS,
  formatChannelMuteA11y,
  formatFocusCompletedWhisper,
  formatFocusPresetA11y,
  formatFocusToggleLabel,
  formatKeyPreviewDescription,
  formatMinuteLabel,
  formatPetA11yLabel,
  formatStemA11yLabel,
  formatStoryDayHeading,
  formatWeatherDialA11y,
  formatZoneDefaultWhisper,
  formatZoneFloorplanA11y,
} from '../i18n/v5Copy';

export {
  BANNED_OBSCURE_HANJA_TERMS,
  HANOK_LEXICON,
  formatChannelMuteA11y,
  formatFocusCompletedWhisper,
  formatFocusPresetA11y,
  formatFocusToggleLabel,
  formatKeyPreviewDescription,
  formatMinuteLabel,
  formatPetA11yLabel,
  formatStemA11yLabel,
  formatStoryDayHeading,
  formatWeatherDialA11y,
  formatZoneDefaultWhisper,
  formatZoneFloorplanA11y,
};

export type HanokLexiconKey = keyof typeof HANOK_LEXICON;

const CJK_IDEOGRAPH_RE = /[\u4E00-\u9FFF]/;

export function containsObscureHanja(text: string): boolean {
  if (!text) return false;
  if (CJK_IDEOGRAPH_RE.test(text)) return true;
  return BANNED_OBSCURE_HANJA_TERMS.some((term) => text.includes(term));
}

export function normalizeToEasyKorean(text: string): string {
  let out = text;
  for (const [re, replacement] of LEGACY_TERM_REPLACEMENTS) {
    out = out.replace(re, replacement);
  }
  return out;
}
