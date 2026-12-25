// 낮 교감 마이크로 생명감(호흡 고리 · 미세 고개/시선 · 쓰다듬기/밥 반응 빛결) 순수 worklet 모듈(RN·core 무의존).
// - 몸 실루엣·크기(sx·sy)는 절대 건드리지 않는다(shapeLock 100% 보존).
// - OS Reduce Motion · 애도 날(mourn) · 밤(night > 0.05) · M4 72h 조용한 구간(quiet) · 연적 풀림 2초(releasing)에서는
//   일체 개입하지 않고 정확히 정지 중립값(REST)을 돌려준다.
import { EYE } from '@mong/core';
import { DRINK_MS } from './answer';
import { breathAt } from './idle';

export interface MicroAliveInput {
  /** 현재 시계(ms) */
  t: number;
  /** 쓰다듬기 탭 시각(ms) */
  petAt: number;
  /** 밥·간식(meal/mealBow/treat) 큐 시작 시각(ms) */
  feedAt: number;
  /** 밤 보간 0..1 */
  night: number;
  /** OS 동작 줄이기 */
  rm: boolean;
  /** 애도 날 */
  mourn: boolean;
  /** M4 72h 조용한 구간 */
  quiet: boolean;
  /** V8 연적 2초 풀림 구간 */
  releasing: boolean;
  /** 문지르기 중(0 or 1) */
  rubbing: number;
  /** 대답·반김 연출 진행 중 */
  answering: boolean;
}

export interface MicroAlive {
  /** 바닥 먹 고임 호흡 배율(1 근처) */
  breathRing: number;
  /** 쉬는 낮의 미세 고개 기울임(rad) */
  microTilt: number;
  /** 쉬는 낮의 미세 시선 x(W) */
  microGx: number;
  /** 쉬는 낮의 미세 시선 y(W) */
  microGy: number;
  /** 쓰다듬기 직후 짧은 번짐 온기 배율(1 이상) */
  petGlow: number;
  /** 쓰다듬기 직후 짧은 기쁨 눈 섞임(0..0.72) */
  petEyeMix: number;
  /** 밥·간식 반응 중 먹 고임 온기 배율(1 이상) */
  feedGlow: number;
  /** 빗·붓결 미세 보조 흔들림(도) */
  combBreath: number;
}

export const MICRO_ALIVE_REST: MicroAlive = {
  breathRing: 1,
  microTilt: 0,
  microGx: 0,
  microGy: 0,
  petGlow: 1,
  petEyeMix: 0,
  feedGlow: 1,
  combBreath: 0,
};

/** 쓰다듬기 직후 짧은 눈·번짐 마이크로 반응 길이(ms) */
export const PET_MICRO_MS = 650;
/** 밥·간식 도착 뒤 먹 고임 온기 길이(ms) */
export const FEED_GLOW_MS = 1500;

/** 낮 교감 마이크로 생명감 계산(순수 worklet — Reduce Motion/애도/밤/72h 고요/sleepRelease 완전 비간섭) */
export function microAliveAt(input: MicroAliveInput): MicroAlive {
  'worklet';
  if (input.rm || input.mourn || input.quiet || input.releasing || input.night > 0.05) {
    return MICRO_ALIVE_REST;
  }

  const b = breathAt(input.t, 3200);
  // 1. 한지 바닥 먹 고임이 숨에 맞춰 부드럽게 번졌다 가라앉는다(v3 shapeLock에서도 호흡이 살아 보임)
  const breathRing = 1 + 0.025 * b;
  const combBreath = 0.45 * Math.sin((input.t / 4700) * Math.PI * 2);

  // 2. 쉬는 낮(대답·문지르기 없음): 극도로 잔잔한 고개·시선 생동감(로봇 정지 해소)
  const idleFree = !input.answering && input.rubbing === 0;
  const microTilt = idleFree ? 0.014 * Math.sin((input.t / 6800) * Math.PI * 2) : 0;
  const microGx = idleFree ? EYE.gazeMax * 0.045 * Math.sin((input.t / 8300) * Math.PI * 2 + 0.7) : 0;
  const microGy = idleFree ? EYE.gazeMax * 0.03 * Math.sin((input.t / 5900) * Math.PI * 2 + 1.4) : 0;

  // 3. 쓰다듬기 직후(0..650ms): 번짐이 부드럽게 피어나고 잠깐 기쁨 호(^ ^)로 반짝
  const pd = input.t - input.petAt;
  let petGlow = 1;
  let petEyeMix = 0;
  if (pd >= 0 && pd < PET_MICRO_MS) {
    const env = Math.sin((pd / PET_MICRO_MS) * Math.PI);
    petGlow = 1 + 0.08 * env;
    if (idleFree) petEyeMix = 0.72 * env;
  }

  // 4. 밥·간식(meal/mealBow/treat) 도착 뒤(DRINK_MS..DRINK_MS+1500ms): 먹 고임이 온기 있게 퍼짐
  const fd = input.t - input.feedAt - DRINK_MS;
  let feedGlow = 1;
  if (fd >= 0 && fd < FEED_GLOW_MS) {
    feedGlow = 1 + 0.07 * Math.sin((fd / FEED_GLOW_MS) * Math.PI);
  }

  return {
    breathRing,
    microTilt,
    microGx,
    microGy,
    petGlow,
    petEyeMix,
    feedGlow,
    combBreath,
  };
}
