// 시트 키보드 회피 계산(순수, RN 불러오지 않음. 시험 bottom-sheet-keyboard.test.ts).
// Android 15+/RN 0.81+는 edge-to-edge 강제라 Modal 창이 adjustResize로 줄지 않고 IME 인셋만 받는다 → 시트를 직접 올려야 한다.
// 다만 기기·설정에 따라 창이 실제로 줄 수도 있어(이중 보정 방지) 줄어든 만큼은 빼고 모자란 만큼만 올린다.

export type KeyboardLike = {
  addListener(name: string, fn: (e: { endCoordinates: { height: number } }) => void): { remove: () => void };
};

/** 올릴 높이 = max(0, 키보드 높이 − (처음 컨테이너 높이 − 지금 컨테이너 높이)) */
export function keyboardLift(kbHeight: number, baseContainer: number, container: number): number {
  const shrunk = Math.max(0, baseContainer - container);
  return Math.max(0, kbHeight - shrunk);
}

/**
 * 키보드 이벤트를 듣고 올릴 높이를 onLift로 알린다. iOS는 willShow/willHide(창이 안 줄어 높이 그대로),
 * Android는 didShow/didHide(Android는 will 계열을 보내지 않는다), 웹은 브라우저가 맡아 아무것도 하지 않는다.
 * 기준 컨테이너 높이는 너비가 같은 동안 본 가장 큰 값(줄어든 레이아웃이 didShow보다 먼저 와도 오염되지 않게). 너비가 바뀌면(회전) 새로 잡는다.
 */
export function trackKeyboardLift(opts: { os: string; keyboard: KeyboardLike; onLift: (lift: number) => void }) {
  const { os, keyboard, onLift } = opts;
  let kb = 0;
  let w = -1;
  let base = 0;
  let h = 0;
  let last = 0;
  let live = true;
  const emit = () => {
    if (!live) return;
    const lift = kb <= 0 ? 0 : os === 'ios' ? kb : keyboardLift(kb, base, h);
    if (lift === last) return;
    last = lift;
    onLift(lift);
  };
  const subs: { remove: () => void }[] = [];
  if (os === 'ios' || os === 'android') {
    const [showEv, hideEv] = os === 'ios' ? ['keyboardWillShow', 'keyboardWillHide'] : ['keyboardDidShow', 'keyboardDidHide'];
    subs.push(
      keyboard.addListener(showEv!, (e) => {
        kb = e.endCoordinates.height;
        emit();
      }),
      keyboard.addListener(hideEv!, () => {
        kb = 0;
        emit();
      }),
    );
  }
  return {
    setContainer(width: number, height: number) {
      base = width !== w ? height : Math.max(base, height);
      w = width;
      h = height;
      emit();
    },
    dispose() {
      live = false;
      subs.forEach((s) => s.remove());
      subs.length = 0;
    },
  };
}
