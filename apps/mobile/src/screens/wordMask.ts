// V15 '쓴 말 보이기' 꺼짐일 때 입력칸 위에 보이는 가림 글자. 공백은 그대로 두고 나머지는 코드 포인트마다 먹점 하나(글자 수만 드러난다 — 먹 칸 수와 같은 정보).
// RN을 불러오지 않는 순수 함수(시험 대상). 입력 문자열은 이 함수를 지나 어디에도 남지 않는다.
const DOT = '•';
export function maskWritten(raw: string, show: boolean): string {
  if (show) return raw;
  return [...raw].map((c) => (/\s/u.test(c) ? c : DOT)).join('');
}
