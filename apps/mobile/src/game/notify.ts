// 로컬 알림 1종(systems 3.6): "간밤의 꿈이 현상됐어요" — 깰 수 있는 시각에 **하나만** 예약한다.
// 경합 방지(리뷰 C8): 모든 작업을 한 줄 큐로 직렬화하고, 고정 identifier로 덮어쓴다.
// 권한은 여기서 묻지 않는다: 묻는 시점(첫 재우기 뒤 사전 문구 동의)은 화면이 정하고 requestPermission을 부른다.
// 마름·방치 알림은 없다(D-03). 웹은 notify.web.ts(no-op).
// 네이티브 모듈이 없는 옛 개발 빌드에서도 죽지 않게 지연 로드한다. 없으면 모든 호출이 실패로 처리되어 알림만 꺼진다.
import { subscribeLocale, t } from '../i18n';

type ExpoNotifications = typeof import('expo-notifications');
let loaded: ExpoNotifications | null = (() => {
  try {
    return require('expo-notifications') as ExpoNotifications;
  } catch {
    return null;
  }
})();
const missing = new Proxy({} as ExpoNotifications, {
  get() {
    throw new Error('expo-notifications native module missing');
  },
});
let Notifications: ExpoNotifications = loaded ?? missing;
import { Linking, Platform } from 'react-native';
import { MEAL_NUDGE_ID, mealNudgeBodyKey } from './mealNudge';

/** 시험 전용: 지연 로드(require)에는 vi.mock이 닿지 않아 가짜 모듈을 직접 꽂는다(null = 되돌림) */
export function __setNotificationsForTest(m: ExpoNotifications | null): void {
  loaded = m;
  Notifications = m ?? missing;
  ready = false;
}

const CHANNEL = 'morning';
const ID = 'mong-morning';
const MEAL_CHANNEL = 'meal-nudge';
let ready = false;
let queue: Promise<unknown> = Promise.resolve();

function setup() {
  if (ready || !loaded) return;
  ready = true;
  // 앱이 앞에 있을 때는 띄우지 않는다(이미 아침 화면이 보인다)
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    setChannel();
    // 언어를 바꾸면 시스템 설정에 보이는 채널 이름도 새 언어로(같은 id로 다시 부르면 이름만 갱신된다, 리뷰 P2)
    subscribeLocale(setChannel);
  }
}

function setChannel() {
  Notifications.setNotificationChannelAsync(CHANNEL, { name: t('notif.channel'), importance: Notifications.AndroidImportance.DEFAULT }).catch(() => {});
  Notifications.setNotificationChannelAsync(MEAL_CHANNEL, { name: t('notif.meal.channel'), importance: Notifications.AndroidImportance.LOW }).catch(() => {});
}

function enqueue<T>(job: () => Promise<T>, fallback: T): Promise<T> {
  const run = queue.then(job, job).catch(() => fallback);
  queue = run;
  return run;
}

export type PermissionState = 'granted' | 'denied' | 'undetermined';

export async function permission(): Promise<PermissionState> {
  setup();
  try {
    const p = await Notifications.getPermissionsAsync();
    if (p.granted) return 'granted';
    return p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'denied';
  }
}

/** OS 권한 창(사전 문구에 동의했을 때, 또는 노트에서 켤 때만) */
export function requestPermission(): Promise<PermissionState> {
  setup();
  return enqueue(async () => {
    const p = await Notifications.requestPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  }, 'denied' as PermissionState);
}

export type NotifyResult = 'scheduled' | 'denied' | 'off';

/** 다음 깨는 시각에 하나만 예약(권한이 이미 있을 때만, 묻지 않는다) */
export function scheduleMorning(at: number): Promise<NotifyResult> {
  setup();
  return enqueue(async (): Promise<NotifyResult> => {
    const p = await Notifications.getPermissionsAsync();
    if (!p.granted) return 'denied';
    await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
    if (at <= Date.now() + 1000) return 'off';
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: t('notif.title'), body: t('notif.body') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
    return 'scheduled';
  }, 'off');
}

/**
 * 밥 알림(V29, D-27): 늘 하나만. 먼저 같은 id를 지우고 건다(Android 재부팅 복구 저장소에 둘이 남지 않게).
 * 권한이 이미 있을 때만(묻지 않는다). id 고정·data 비움·반복 없음. 문구 고르기는 깸 번호·난수뿐(말과 무관).
 */
export function scheduleMealNudge(at: number): Promise<NotifyResult> {
  setup();
  return enqueue(async (): Promise<NotifyResult> => {
    await Notifications.cancelScheduledNotificationAsync(MEAL_NUDGE_ID).catch(() => {});
    const p = await Notifications.getPermissionsAsync();
    if (!p.granted) return 'denied';
    // 지난 시각 거름은 계산(mealNudgeAt, 앱 시계)이 이미 했다
    await Notifications.scheduleNotificationAsync({
      identifier: MEAL_NUDGE_ID,
      content: { body: t(mealNudgeBodyKey(Math.floor(at / 86_400_000))), data: {} },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: MEAL_CHANNEL },
    });
    return 'scheduled';
  }, 'off');
}

/** 예약과 알림 센터에 남은 밥 알림을 id로만 지운다(꿈 알림을 함께 지우지 않는다) */
export function cancelMealNudge(): Promise<void> {
  setup();
  return enqueue(async () => {
    await Notifications.cancelScheduledNotificationAsync(MEAL_NUDGE_ID).catch(() => {});
    await Notifications.dismissNotificationAsync(MEAL_NUDGE_ID).catch(() => {});
  }, undefined);
}

export function cancelMorning(): Promise<void> {
  return enqueue(async () => {
    await Notifications.cancelScheduledNotificationAsync(ID);
  }, undefined);
}

/** 권한을 영구 거절한 뒤 노트에서 켤 때: OS 설정 열기 */
export function openSettings(): void {
  Linking.openSettings().catch(() => {});
}
