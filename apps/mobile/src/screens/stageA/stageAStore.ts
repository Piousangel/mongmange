// Stage A 로컬 상태 저장소(R11 무추적: 수면 시각·수면 길이·스트릭·건강지표·PII 0건).
// - 사용자가 고른 수동 도시(17개), 오늘의 먹빛, 3슬롯 배치 소품만 기기 로컬 kv에 보관한다.
import { useSyncExternalStore } from 'react';
import type { InkMoodId, PropSlot } from '../../data/worldBible';
import { kv } from '../../game/storage';

const STORAGE_KEY = 'mong.stageA.prefs.v1';

export interface StageAPersistedState {
  readonly activeMood: InkMoodId;
  readonly selectedCityId: string;
  readonly placedProps: {
    readonly slotA: string;
    readonly slotB: string;
    readonly slotC: string;
  };
}

const DEFAULT_STAGE_A_STATE: StageAPersistedState = {
  activeMood: 'celadon',
  selectedCityId: 'seoul',
  placedProps: {
    slotA: 'prop-celadon-cup',
    slotB: 'prop-lantern',
    slotC: 'prop-inkstone',
  },
};

const VALID_MOODS = new Set<InkMoodId>(['amber', 'celadon', 'plum', 'indigo', 'mist']);

function loadState(): StageAPersistedState {
  try {
    const raw = kv.getString(STORAGE_KEY);
    if (!raw) return DEFAULT_STAGE_A_STATE;
    const parsed = JSON.parse(raw) as Partial<StageAPersistedState>;
    const activeMood =
      parsed.activeMood && VALID_MOODS.has(parsed.activeMood) ? parsed.activeMood : DEFAULT_STAGE_A_STATE.activeMood;
    const selectedCityId =
      typeof parsed.selectedCityId === 'string' && parsed.selectedCityId.length > 0
        ? parsed.selectedCityId
        : DEFAULT_STAGE_A_STATE.selectedCityId;
    const pp = parsed.placedProps;
    return {
      activeMood,
      selectedCityId,
      placedProps: {
        slotA: typeof pp?.slotA === 'string' ? pp.slotA : DEFAULT_STAGE_A_STATE.placedProps.slotA,
        slotB: typeof pp?.slotB === 'string' ? pp.slotB : DEFAULT_STAGE_A_STATE.placedProps.slotB,
        slotC: typeof pp?.slotC === 'string' ? pp.slotC : DEFAULT_STAGE_A_STATE.placedProps.slotC,
      },
    };
  } catch {
    return DEFAULT_STAGE_A_STATE;
  }
}

let currentState: StageAPersistedState = loadState();
const listeners = new Set<() => void>();

function commit(next: StageAPersistedState): void {
  currentState = next;
  try {
    kv.set(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* 저장 실패 시 메모리 상태만 유지 */
  }
  for (const l of listeners) l();
}

export function getStageAState(): StageAPersistedState {
  return currentState;
}

export function setStageAMood(mood: InkMoodId): void {
  if (currentState.activeMood === mood) return;
  commit({ ...currentState, activeMood: mood });
}

export function setStageACity(cityId: string): void {
  if (currentState.selectedCityId === cityId) return;
  commit({ ...currentState, selectedCityId: cityId });
}

export function setStageAProp(slot: PropSlot, propId: string): void {
  if (currentState.placedProps[slot] === propId) return;
  commit({
    ...currentState,
    placedProps: {
      ...currentState.placedProps,
      [slot]: propId,
    },
  });
}

export function useStageAState(): StageAPersistedState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => currentState,
    () => DEFAULT_STAGE_A_STATE,
  );
}
