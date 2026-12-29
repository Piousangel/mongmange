// Android 홈 화면 한지 위젯 작업 핸들러. react-native-android-widget가 위젯 추가·갱신 때 헤드리스 JS로 부른다.
// 시간대·계절 한지/밤먹 배경 + 미니 수묵 몽망이 모티프 + 깔끔한 이름·한 줄 + TalkBack 라벨.
// M3: 최소 110dp×110dp + 200% 시스템 글자 확대에서도 잘림 없도록 컴팩트 치수를 유지한다.
import { FlexWidget, SvgWidget, TextWidget, registerWidgetTaskHandler, type WidgetTaskHandlerProps } from 'react-native-android-widget';
import { ANDROID_WIDGET_LAYOUT, decodeWidgetPayload, widgetA11yLabel, type WidgetPayload } from './state';
import { readAndroidWidgetValue } from './value';

type Hex = `#${string}`;

function sumiSvg(payload: WidgetPayload): string {
  const isInk = payload.tone === 'ink';
  const body = isInk ? '#2C2A27' : '#262523';
  const halo = isInk ? '#4A5068' : '#A99F8E';
  const eye = isInk ? '#E9E2D2' : '#EFE8DA';
  const rim = isInk ? '#C8B99B' : '#262523';
  const rimOp = isInk ? '0.68' : '0';
  const eyes =
    payload.state === 'asleep'
      ? `<path d="M29 36 Q33 39 37 36" stroke="${eye}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M43 36 Q47 39 51 36" stroke="${eye}" stroke-width="2" fill="none" stroke-linecap="round"/>`
      : payload.state === 'sleepy'
        ? `<path d="M29 36 Q33 37.5 37 36" stroke="${eye}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M43 36 Q47 37.5 51 36" stroke="${eye}" stroke-width="2" fill="none" stroke-linecap="round"/>`
        : `<circle cx="33" cy="35.5" r="2.6" fill="${eye}"/><circle cx="47" cy="35.5" r="2.6" fill="${eye}"/>`;
  const lunar =
    isInk && !payload.quiet
      ? `<circle cx="64" cy="14" r="4.5" fill="#E6D3AE" fill-opacity="0.72"/>${payload.lunar === 'full' ? '' : `<circle cx="66" cy="13" r="4" fill="${payload.bgHex}"/>`}`
      : '';
  const morningSeal =
    !isInk && !payload.quiet && (payload.hasFreshMorningPostcard || payload.timeOfDay === 'morning')
      ? '<circle cx="66" cy="12" r="3.6" fill="#C2492B" fill-opacity="0.90"/>'
      : '';
  const moodDot =
    !payload.quiet && payload.inkMoodHex
      ? `<circle cx="14" cy="12" r="3.4" fill="${payload.inkMoodHex}"/>`
      : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 64">${lunar}${morningSeal}${moodDot}<ellipse cx="40" cy="53" rx="23" ry="5.5" fill="${halo}" fill-opacity="0.22"/><path d="M55 43 Q65 37 64 25 Q63 21 60 24 Q58 32 53 38 Z" fill="${body}"/><ellipse cx="32" cy="19" rx="3.8" ry="6.2" transform="rotate(-12 32 19)" fill="${body}"/><ellipse cx="48" cy="19" rx="3.8" ry="6.2" transform="rotate(12 48 19)" fill="${body}"/><path d="M21 43 C21 26 28 19 40 19 C52 19 59 26 59 43 C59 49 52 52 40 52 C28 52 21 49 21 43 Z" fill="${body}" stroke="${rim}" stroke-opacity="${rimOp}" stroke-width="1.2"/>${eyes}</svg>`;
}

export function renderMongWidget(value: string | undefined, wide = false) {
  const payload = decodeWidgetPayload(value);
  const bg = payload.bgHex as Hex;
  const fg = payload.inkHex as Hex;
  const sub = (payload.tone === 'ink' ? '#B9B3A5' : '#6A655D') as Hex;
  const a11y = widgetA11yLabel(payload);
  const L = ANDROID_WIDGET_LAYOUT;
  const displaySubline = !payload.quiet ? (payload.solarTermLine || payload.note) : '';
  const headerLabel = !payload.quiet && payload.solarTermName ? `${payload.solarTermName} · ${payload.name}` : payload.name;

  if (wide) {
    return (
      <FlexWidget
        accessibilityLabel={a11y}
        clickAction="OPEN_APP"
        style={{
          height: 'match_parent',
          width: 'match_parent',
          backgroundColor: bg,
          borderRadius: 16,
          padding: 12,
          flexDirection: 'row',
          justifyContent: 'flex-start',
          alignItems: 'center',
        }}
      >
        <SvgWidget svg={sumiSvg(payload)} style={{ width: 64, height: 52 }} />
        <FlexWidget style={{ flexDirection: 'column', marginLeft: 10, flex: 1 }}>
          <TextWidget
            text={headerLabel}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 13, color: fg }}
          />
          {displaySubline.length > 0 && (
            <TextWidget
              text={displaySubline}
              maxLines={2}
              truncate="END"
              style={{ fontSize: 11, color: sub, marginTop: 3 }}
            />
          )}
        </FlexWidget>
      </FlexWidget>
    );
  }

  return (
    <FlexWidget
      accessibilityLabel={a11y}
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: bg,
        borderRadius: 16,
        padding: L.paddingDp,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <SvgWidget svg={sumiSvg(payload)} style={{ width: L.svgWidthDp, height: L.svgHeightDp }} />
      <TextWidget
        text={payload.name}
        maxLines={1}
        truncate="END"
        style={{
          fontSize: L.nameFontDp,
          color: fg,
          textAlign: 'center',
          marginTop: L.nameMarginTopDp,
          adjustsFontSizeToFit: true,
        }}
      />
      {displaySubline.length > 0 && (
        <TextWidget
          text={displaySubline}
          maxLines={1}
          truncate="END"
          style={{
            fontSize: L.noteFontDp,
            color: sub,
            textAlign: 'center',
            marginTop: L.noteMarginTopDp,
            adjustsFontSizeToFit: true,
          }}
        />
      )}
    </FlexWidget>
  );
}

export async function mongWidgetTaskHandler({ widgetAction, widgetInfo, renderWidget }: WidgetTaskHandlerProps): Promise<void> {
  if (widgetAction === 'WIDGET_DELETED') return;
  const wide = (widgetInfo?.width ?? 0) >= 220;
  renderWidget(renderMongWidget(readAndroidWidgetValue(), wide));
}

export function registerMongWidget(): void {
  registerWidgetTaskHandler(mongWidgetTaskHandler);
}
