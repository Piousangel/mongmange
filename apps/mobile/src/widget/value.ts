// 위젯 값 쓰기·읽기(iOS App Group UserDefaults · Android MMKV `mong.widget` + react-native-android-widget).
// 기존 평문 이름 값과 v2 한지 상태 JSON 페이로드를 같은 키(`mong.widget.v1`)로 하위 호환 처리한다.
// 모듈이 없거나 웹이면 아무 일도 하지 않는다(위젯은 부가 기능 — 앱을 죽이지 않는다).
import { Platform } from 'react-native';
import type { Locale } from '../i18n';
import { optionalModule } from '../lib/optionalModule';
import { ANDROID_WIDGET_NAME, ANDROID_WIDGET_STORE_ID, WIDGET_VALUE_KEY } from './contract';
import { decodeWidgetPayload, encodeWidgetPayload, type WidgetPayload } from './state';

function androidStore() {
  return optionalModule(() => (require('react-native-mmkv') as typeof import('react-native-mmkv')).createMMKV({ id: ANDROID_WIDGET_STORE_ID }));
}

/** 위젯이 읽을 원시 문자열 값을 쓴다(평문 이름 또는 v2 JSON). 썼으면 true */
export function writeWidgetValue(value: string): boolean {
  if (Platform.OS === 'ios') {
    const bridge = optionalModule(() => (require('../../modules/widget-bridge') as typeof import('../../modules/widget-bridge')).default);
    if (!bridge) return false;
    try {
      return bridge.setValue(value) === true;
    } catch {
      return false;
    }
  }
  if (Platform.OS === 'android') {
    const store = androidStore();
    if (!store) return false;
    try {
      store.set(WIDGET_VALUE_KEY, value);
    } catch {
      return false;
    }
    try {
      const widget = optionalModule(() => require('react-native-android-widget') as typeof import('react-native-android-widget'));
      void Promise.resolve(widget?.requestWidgetUpdate({ widgetName: ANDROID_WIDGET_NAME, renderWidget: () => require('./androidTask').renderMongWidget(value) })).catch(() => undefined);
    } catch {
      // 값은 이미 저장됨 — 다시 그리기 요청 실패가 앱을 죽이지 않는다
    }
    return true;
  }
  return false;
}

/** 정화된 한지 위젯 상태 페이로드를 직렬화해 쓴다 */
export function writeWidgetState(payload: WidgetPayload): boolean {
  return writeWidgetValue(encodeWidgetPayload(payload));
}

/** Android 위젯 작업 핸들러가 읽는 원시 값 */
export function readAndroidWidgetValue(): string | undefined {
  try {
    return androidStore()?.getString(WIDGET_VALUE_KEY);
  } catch {
    return undefined;
  }
}

/** Android 위젯용 복호화 상태(빈 값·평문·손상 JSON을 모두 안전 복구한다) */
export function readAndroidWidgetState(fallbackLocale?: Locale): WidgetPayload {
  return decodeWidgetPayload(readAndroidWidgetValue(), fallbackLocale);
}
