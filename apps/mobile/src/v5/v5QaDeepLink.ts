// v5.0 Headless QA Deep-Link Parser (mongmangi://qa?view=v5_hanok&...) — Zero Visible Dev Chrome
import { isHanokZoneId } from './hanokZones';
import type { HanokZoneId, WeatherKind } from './types';

export type V5QaFocusPanel =
  | 'default'
  | 'sirutteok'
  | 'gate'
  | 'persimmon'
  | 'sarang'
  | 'mixer'
  | 'routine'
  | 'story';

export interface V5QaDeepLinkParams {
  readonly view: 'v5_hanok';
  readonly zone: HanokZoneId;
  readonly weather: WeatherKind;
  readonly hanokKey: boolean;
  readonly seasonPassActive: boolean;
  readonly tripActive: boolean;
  readonly lowTierGpu: boolean;
  readonly showFloorplan: boolean;
  readonly openFloorplanModal: boolean;
  readonly previewLockedZone: HanokZoneId | null;
  readonly panel: V5QaFocusPanel;
}

const VALID_WEATHERS = new Set<WeatherKind>(['clear', 'rain', 'snow', 'fog', 'wind']);
const VALID_PANELS = new Set<V5QaFocusPanel>([
  'default',
  'sirutteok',
  'gate',
  'persimmon',
  'sarang',
  'mixer',
  'routine',
  'story',
]);

export function parseV5QaDeepLink(rawUrl: string | null | undefined): V5QaDeepLinkParams | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  const isQaScheme =
    trimmed.startsWith('mongmangi://qa') ||
    trimmed.startsWith('mongmang://qa') ||
    trimmed.startsWith('https://mongmang.ink/m/qa') ||
    trimmed.includes('qa_capture=1');
  if (!isQaScheme) return null;

  const queryStart = trimmed.indexOf('?');
  const search = queryStart >= 0 ? trimmed.slice(queryStart + 1) : '';
  const q = new URLSearchParams(search);

  if (q.get('view') !== 'v5_hanok') return null;

  const rawZone = q.get('zone');
  const zone: HanokZoneId = isHanokZoneId(rawZone) ? rawZone : 'maru';

  const rawWeather = q.get('weather');
  const weather: WeatherKind =
    rawWeather && VALID_WEATHERS.has(rawWeather as WeatherKind)
      ? (rawWeather as WeatherKind)
      : 'clear';

  const rawLocked = q.get('previewLocked');
  const previewLockedZone: HanokZoneId | null = isHanokZoneId(rawLocked) ? rawLocked : null;

  // Support shorthand boolean panel flags (&mixer=1, &routine=1, &story=1) as well as &panel=...
  const shorthandPanel: V5QaFocusPanel | null =
    q.get('mixer') === '1'
      ? 'mixer'
      : q.get('routine') === '1'
        ? 'routine'
        : q.get('story') === '1'
          ? 'story'
          : null;

  const rawPanel = shorthandPanel ?? q.get('panel') ?? q.get('action') ?? 'default';
  const panel: V5QaFocusPanel = VALID_PANELS.has(rawPanel as V5QaFocusPanel)
    ? (rawPanel as V5QaFocusPanel)
    : 'default';

  return {
    view: 'v5_hanok',
    zone,
    weather,
    hanokKey: q.get('key') === '1',
    seasonPassActive: q.get('pass') === '1',
    tripActive: q.get('trip') === '1',
    lowTierGpu: q.get('lowTierGpu') === '1',
    showFloorplan: q.get('floorplan') !== '0',
    openFloorplanModal: q.get('floorplan') === '1',
    previewLockedZone,
    panel,
  };
}
