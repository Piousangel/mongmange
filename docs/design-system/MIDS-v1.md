# MIDS v1.2 — Mongmange Hanji Ink Living Design & Motion System

> **버전**: `1.2.0` (`MIDS_VERSION = '1.2.0'`)  
> **정본 SSOT 코드**: [`apps/mobile/src/design-system/midsTokens.ts`](../../apps/mobile/src/design-system/midsTokens.ts) · [`apps/mobile/src/design-system/midsMotion.ts`](../../apps/mobile/src/design-system/midsMotion.ts) · [`apps/mobile/src/design-system/midsDriftScanner.ts`](../../apps/mobile/src/design-system/midsDriftScanner.ts) · [`apps/web-static/scripts/mids-web-tokens.mjs`](../../apps/web-static/scripts/mids-web-tokens.mjs)  
> **실배선 완료 화면 (v1.0 + v1.1 + v1.2 모바일 전 12화면/레이어 + `mongmang.ink` 웹)**: [`NightInkstoneRitualView.tsx`](../../apps/mobile/src/screens/phase2/NightInkstoneRitualView.tsx) · [`AmbientCraftLayers.tsx`](../../apps/mobile/src/screens/phase2/AmbientCraftLayers.tsx) · [`MaruHomeView.tsx`](../../apps/mobile/src/screens/phase1/MaruHomeView.tsx) · [`NightHanjiSlumberView.tsx`](../../apps/mobile/src/screens/phase2/NightHanjiSlumberView.tsx) · [`HanjiDreamPostcardSheet.tsx`](../../apps/mobile/src/raising/HanjiDreamPostcardSheet.tsx) · [`HanjiMemoryArchiveSheet.tsx`](../../apps/mobile/src/raising/HanjiMemoryArchiveSheet.tsx) · [`LivingStagingOverlay.tsx`](../../apps/mobile/src/raising/LivingStagingOverlay.tsx) · [`BojagiOutingView.tsx`](../../apps/mobile/src/screens/phase1/BojagiOutingView.tsx) · [`InkSealAlbumSheet.tsx`](../../apps/mobile/src/screens/phase1/InkSealAlbumSheet.tsx) · [`RefreshmentCareSheet.tsx`](../../apps/mobile/src/screens/phase1/RefreshmentCareSheet.tsx) · [`GrowthBranchesView.tsx`](../../apps/mobile/src/screens/phase1/GrowthBranchesView.tsx) · [`FirstMeetingScrollOverlay.tsx`](../../apps/mobile/src/raising/FirstMeetingScrollOverlay.tsx) · [`apps/web-static`](../../apps/web-static)  
> **철학**: 금융 유틸리티형 시스템(TDS)의 정밀한 토큰·물리 규율을 기반으로, **한지(Hanji)·먹물(Sumi Ink)·돌벼루(Inkstone)·인주(Vermilion Seal)**의 촉각적 물성과 3단계 서사 연출 아크(Anticipation → Impact → Settle)를 모바일과 웹(`mongmang.ink`) 단일 진실원천(SSOT)으로 규격화한다.

---

## 1. Foundation

### 1.1 OKLCH + sRGB Hex 시맨틱 컬러 토큰 (Light Hanji & Dark Night Ink)

모든 시맨틱 컬러 토큰은 표준 sRGB→OKLCH 변환으로 실측한 지각 균일 색공간(`OKLCH`) 좌표와 `sRGB Hex`를 동시에 보관한다(`ΔL < 0.0001`, `ΔH < 0.01°`). 모든 텍스트·강조·상태·5원석 먹빛 토큰은 `surface.paper`, `surface.hanjiCard`, `surface.inkwell` 및 `innerHighlight` 알파 합성 서피스 전 조합에서 Python WCAG 2.1 실측 기준 **AAA (`>= 7.0:1`)**를, 비텍스트 상호작용 경계선은 **SC 1.4.11 (`>= 3.0:1`)**을 100% 충족한다.

#### A. Light Hanji 테마 (`mode: 'light'`)

| 토큰 키 | sRGB Hex / RGBA | OKLCH 좌표 | vs `paper` | vs `hanjiCard` | vs `inkwell` | WCAG 판정 |
|---|---|---|---:|---:|---:|---|
| `surface.paper` | `#F6F0E4` | `oklch(0.9565 0.0172 84.59)` | 1.00:1 | 1.08:1 | 1.08:1 | 기본 한지 지면 |
| `surface.hanjiCard` | `#FCF9F2` | `oklch(0.9825 0.0098 87.47)` | 1.08:1 | 1.00:1 | 1.17:1 | 부상 한지 카드 |
| `surface.inkwell` | `#EFE7D9` | `oklch(0.9305 0.0206 81.78)` | 1.08:1 | 1.17:1 | 1.00:1 | 오목 한지/눌림 |
| `surface.ribbon` | `rgba(247, 242, 232, 0.94)` | `oklch(0.9623 0.0143 84.58 / 0.94)` | — | — | — | 원화 위 94% 한지 띠 |
| `surface.ribbonSolid` | `#F7F2E8` | `oklch(0.9623 0.0143 84.58)` | 1.02:1 | 1.06:1 | 1.10:1 | 입력 한지 띠 |
| `surface.overlay` | `rgba(248, 244, 236, 0.98)` | `oklch(0.9680 0.0114 84.58 / 0.98)` | — | — | — | K3/모달 시트 |
| `surface.k3Backdrop` | `rgba(24, 20, 18, 0.42)` | `oklch(0.1953 0.0077 48.31 / 0.42)` | — | — | — | K3 차분한 가림막 |
| `surface.innerHighlight` | `rgba(255, 252, 246, 0.22)` | `oklch(0.9917 0.0085 84.57 / 0.22)` | — | — | — | Light 안쪽 한지 하이라이트 |
| `ink.primary` | `#1F1B18` | `oklch(0.2256 0.0085 59.21)` | **15.06:1** | **16.26:1** | **13.92:1** | **AAA** |
| `ink.secondary` | `#433A31` | `oklch(0.3550 0.0197 67.12)` | **9.80:1** | **10.58:1** | **9.06:1** | **AAA** |
| `ink.muted` | `#51463C` | `oklch(0.4022 0.0221 64.42)` | **8.08:1** | **8.72:1** | **7.46:1** | **AAA** |
| `ink.onAccent` | `#FAF6EE` | `oklch(0.9740 0.0114 84.58)` | — | — | — | vs `vermilion` **8.52:1** · vs `crisis109` **15.86:1 (AAA)** |
| `accent.vermilion` | `#852618` | `oklch(0.4160 0.1321 31.34)` | **8.09:1** | **8.73:1** | **7.48:1** | **AAA** |
| `accent.ember` | `#663F0E` | `oklch(0.4049 0.0814 66.72)` | **8.11:1** | **8.75:1** | **7.49:1** | **AAA** |
| `accent.pine` | `#234D41` | `oklch(0.3860 0.0518 172.55)` | **8.37:1** | **9.04:1** | **7.74:1** | **AAA** |
| `state.success` | `#214F3E` | `oklch(0.3898 0.0588 166.60)` | **8.21:1** | **8.87:1** | **7.59:1** | **AAA** |
| `state.warning` | `#64400E` | `oklch(0.4043 0.0796 69.70)` | **8.11:1** | **8.75:1** | **7.50:1** | **AAA** |
| `state.error` | `#852417` | `oklch(0.4137 0.1341 30.91)` | **8.18:1** | **8.83:1** | **7.56:1** | **AAA** |
| `state.crisis109` | `#1F1B18` | `oklch(0.2256 0.0085 59.21)` | **15.06:1** | **16.26:1** | **13.92:1** | **AAA** (비자극 먹빛) |
| `border.default` | `#7A6D5E` | `oklch(0.5425 0.0279 71.17)` | **4.43:1** | **4.78:1** | **4.09:1** | **SC 1.4.11 PASS** |
| `border.strong` | `#4E4339` | `oklch(0.3910 0.0223 64.39)` | **8.46:1** | **9.14:1** | **7.82:1** | **SC 1.4.11 + AAA** |

#### B. Dark Night Ink 테마 (`mode: 'dark'`)

| 토큰 키 | sRGB Hex / RGBA | OKLCH 좌표 | vs `paper` | vs `hanjiCard` | vs `inkwell` | WCAG 판정 |
|---|---|---|---:|---:|---:|---|
| `surface.paper` | `#121826` | `oklch(0.2103 0.0294 266.12)` | 1.00:1 | 1.12:1 | 1.07:1 | 밤먹 지면 |
| `surface.hanjiCard` | `#1A2236` | `oklch(0.2546 0.0397 266.94)` | 1.12:1 | 1.00:1 | 1.20:1 | 밤 서실 카드 |
| `surface.inkwell` | `#0C101B` | `oklch(0.1748 0.0238 268.54)` | 1.07:1 | 1.20:1 | 1.00:1 | 깊은 벼루 홈 |
| `surface.ribbon` | `rgba(20, 26, 42, 0.94)` | `oklch(0.2202 0.0328 267.94 / 0.94)` | — | — | — | 밤 원화 위 94% 띠 |
| `surface.ribbonSolid` | `#151C2D` | `oklch(0.2285 0.0348 266.57)` | 1.04:1 | 1.08:1 | 1.11:1 | 밤 입력 띠 |
| `surface.overlay` | `rgba(22, 29, 46, 0.98)` | `oklch(0.2327 0.0347 266.61 / 0.98)` | — | — | — | 밤 K3/모달 시트 |
| `surface.k3Backdrop` | `rgba(8, 10, 16, 0.62)` | `oklch(0.1455 0.0136 269.43 / 0.62)` | — | — | — | 밤 K3 차분한 가림막 |
| `surface.innerHighlight` | `rgba(243, 237, 224, 0.06)` | `oklch(0.9473 0.0184 86.15 / 0.06)` | — | — | — | Dark 안쪽 밤 한지 하이라이트 |
| `ink.primary` | `#F3EDE0` | `oklch(0.9473 0.0184 86.15)` | **15.20:1** | **13.58:1** | **16.28:1** | **AAA** |
| `ink.secondary` | `#D6CEBE` | `oklch(0.8535 0.0235 84.59)` | **11.34:1** | **10.13:1** | **12.15:1** | **AAA** |
| `ink.muted` | `#CAC1B0` | `oklch(0.8136 0.0254 83.41)` | **9.93:1** | **8.87:1** | **10.64:1** | **AAA** |
| `ink.onAccent` | `#121826` | `oklch(0.2103 0.0294 266.12)` | — | — | — | vs `vermilion` **9.46:1** · vs `crisis109` **15.20:1 (AAA)** |
| `accent.vermilion` | `#FAA99A` | `oklch(0.8098 0.0988 30.90)` | **9.46:1** | **8.45:1** | **10.14:1** | **AAA** |
| `accent.ember` | `#E3BF85` | `oklch(0.8227 0.0854 79.05)` | **10.18:1** | **9.09:1** | **10.91:1** | **AAA** |
| `accent.pine` | `#8CD1BA` | `oklch(0.8082 0.0772 171.38)` | **10.09:1** | **9.01:1** | **10.80:1** | **AAA** |
| `state.success` | `#8FD6BC` | `oklch(0.8217 0.0805 169.32)` | **10.56:1** | **9.44:1** | **11.32:1** | **AAA** |
| `state.warning` | `#E8C482` | `oklch(0.8368 0.0933 82.00)` | **10.68:1** | **9.54:1** | **11.44:1** | **AAA** |
| `state.error` | `#FBAC9C` | `oklch(0.8165 0.0965 31.88)` | **9.70:1** | **8.66:1** | **10.39:1** | **AAA** |
| `state.crisis109` | `#F3EDE0` | `oklch(0.9473 0.0184 86.15)` | **15.20:1** | **13.58:1** | **16.28:1** | **AAA** |
| `border.default` | `#8A93A6` | `oklch(0.6623 0.0301 265.35)` | **5.75:1** | **5.13:1** | **6.15:1** | **SC 1.4.11 PASS** |
| `border.strong` | `#B2BACB` | `oklch(0.7880 0.0257 265.55)` | **9.10:1** | **8.13:1** | **9.75:1** | **SC 1.4.11 + AAA** |

#### C. 테마 대응 5원석 먹빛 토큰 (`MIDS_STONE_INKS`)

| 원석 ID | Light Hex / OKLCH | Light 최소 대비(전 서피스) | Dark Hex / OKLCH | Dark 최소 대비(전 서피스) | 판정 |
|---|---|---:|---|---:|---|
| `ochre` (황토) | `#663F0E` · `oklch(0.4049 0.0814 66.72)` | **7.49:1** | `#E5C28A` · `oklch(0.8314 0.0827 78.97)` | **8.48:1** | **AAA** |
| `celadon` (청자) | `#214D40` · `oklch(0.3847 0.0541 171.57)` | **7.77:1** | `#90D4BE` · `oklch(0.8183 0.0756 172.10)` | **8.43:1** | **AAA** |
| `vermilion` (주홍) | `#852618` · `oklch(0.4160 0.1321 31.34)` | **7.48:1** | `#FAA99A` · `oklch(0.8098 0.0988 30.90)` | **7.65:1** | **AAA** |
| `indigo` (먹남) | `#22344F` · `oklch(0.3231 0.0539 258.28)` | **10.23:1** | `#AFC9F7` · `oklch(0.8324 0.0708 261.76)` | **8.55:1** | **AAA** |
| `silver` (은빛) | `#47433E` · `oklch(0.3852 0.0099 73.60)` | **7.99:1** | `#D2CCC1` · `oklch(0.8470 0.0164 82.79)` | **8.98:1** | **AAA** |

#### D. 알파 합성 실렌더 서피스 실측 검증 (`innerHighlight` 2중 합성 포함)

| 합성 조합 (`getHanjiDepthStyles(mode).innerHighlight` 반영) | 합성 후 실측 대비 | 판정 |
|---|---:|---|
| Light `ribbon` (94% over `#221D1A`) + Light `innerHighlight` (22%) vs `ink.primary / secondary / muted` | **14.29 / 9.29 / 7.66:1** | **AAA** |
| Light `ribbonSolid` + Light `innerHighlight` (22%) vs `ink.primary / muted` | **15.62 / 8.37:1** | **AAA** |
| Light `overlay` (98% over `#221D1A`) + Light `innerHighlight` (22%) vs `ink.primary / secondary / muted` | **15.37 / 10.00 / 8.24:1** | **AAA** |
| Dark `ribbon` (94% over `#2E384D`) + Dark `innerHighlight` (6%) vs `ink.primary / secondary / muted` | **12.55 / 9.37 / 8.20:1** | **AAA** |
| Dark `ribbonSolid` + Dark `innerHighlight` (6%) vs `ink.primary / muted` | **12.53 / 8.19:1** | **AAA** |
| Dark `overlay` (98% over `#2E384D`) + Dark `innerHighlight` (6%) vs `ink.primary / secondary / muted` | **12.29 / 9.17 / 8.03:1** | **AAA** |

---

### 1.2 타이포그래피 계층 (`MIDS_TYPOGRAPHY`)

- **한국어 명조**: `Gowun Batang` (제목·서사·한 줄 시) · **영어 명조**: `Cormorant Garamond` (`title`: Medium, `line`: Medium Italic, x-height 보정 `1.16x`, 자간 `+1%`).
- **UI 고딕**: `Pretendard` (라벨·버튼·상태·원석명).
- **어절 줄바꿈 불변식**: 웹 `word-break: keep-all`, iOS `lineBreakStrategyIOS="hangul-word"`, Android `U+2060` Word Joiner (`KText` 자동 적용).

| 역할 (`MIDS_TYPOGRAPHY`) | 패밀리 | 크기 | 행간 | 자간 | 굵기 | `maxFontSizeMultiplier` | 용도 |
|---|---|---:|---:|---:|---:|---:|---|
| `display` | Serif (`title`) | 24pt | 34pt | +4% (`+0.96`) | 400 | `1.5` | 봉투·첫 만남 대형 타이틀 |
| `title` | Serif (`title`) | 17pt | 24pt | +4% (`+0.68`) | 400 | `1.75` | K3 시트·엽서·모달 제목 |
| `ritualBody` | Serif (`line`) | 14pt | 22pt | +4% (`+0.56`) | 400 | `2.0` | 한지 한 줄 입력·본문 |
| `whisper` | Serif (`line`) | 13pt | 20pt | +4% (`+0.52`) | 400 | `2.0` | 상단 저녁 서사·여운 문장 |
| `bodySans` | Sans | 13pt | 20pt | 0 | 600 | `2.0` | K3 안내 본문·보조 액션 |
| `actionLabel` | Sans | 14pt | 20pt | 0 | 700 | `2.0` | 109/1577 등 핵심 버튼 |
| `microStrong` | Sans | 12pt | 17pt | 0 | 700 | `2.0` | 돌아가기·낙관·Diegetic 힌트 |
| `micro` | Sans | 11pt | 16pt | 0 | 600 | `2.0` | 5원석 라벨·무드 상태 |

---

### 1.3 간격(4pt Grid) · 한지 유기적 반경 · 고도(Elevation & Warm Shadow)

- **4pt 공간 그리드 (`MIDS_SPACING`)**: `none(0)` · `hair(2)` · `xxs(4)` · `xs(8)` · `sm(12)` · `md(16)` · `lg(20)` · `xl(24)` · `xxl(32)` · `xxxl(40)`
  - 최소 터치 타깃: `touchMin = 44pt` (주홍 낙관 최소 `48×48pt`, 원석 히트박스 `50×48pt`)
  - 세이프 에어리어 띠 하한: `ribbonTopMin = 58pt`, `ribbonBottomMin = 38pt`, `ribbonInsetX = 14pt`
- **한지 유기적 반경 (`MIDS_RADIUS`)**: `none(0)` · `hair(1)` · `sealInner(2)` · `action(3)` · `seal(4)` · `inkDrop(4)` · `chip(8)` · `card(12)` · `sheet(20)` · `inkwell(28)` · `pill(999)`
- **고도 & 따뜻한 먹 그림자 (`MIDS_ELEVATION_BY_THEME`)**: 순수 `#000000` 차가운 드롭 섀도우 금지. Light는 따뜻한 먹색(`#2B2219`)·깊은 인주(`#5C1B12`), Dark는 밤먹 그림자(`#070A12`)·밤인주(`#2A0F0B`) 사용.
  - `paper`: offset `(0, 2)`, opacity `0.08`, radius `6`, elevation `2`
  - `dock`: offset `(0, 3)`, opacity `0.09`, radius `7`, elevation `2`
  - `overlay`: offset `(0, 4)`, opacity `0.12`, radius `10`, elevation `4`
  - `seal`: offset `(0, 2)`, opacity `0.20`, radius `4`, elevation `3`
  - `speech`: offset `(0, 2)`, opacity `0.07`, radius `5`, elevation `2`

---

### 1.4 컴포넌트 상태 5종 매트릭스 (`MIDS_COMPONENT_STATES`)

| 상태 | Surface (Light / Dark) | Ink (Light / Dark) | Border (Light / Dark) | Opacity | Scale | Haptic |
|---|---|---|---|---:|---:|---|
| `default` | `#F7F2E8` / `#151C2D` | `#1F1B18` / `#F3EDE0` | `border.rule` | `1.00` | `1.00` | `none` |
| `pressed` | `#EFE7D9` / `#0C101B` | `#1F1B18` / `#F3EDE0` | `border.strong` | `0.94` | `0.96` | `soft` |
| `disabled` | `#EFE7D9` / `#0C101B` | `#51463C` / `#CAC1B0` | `border.hairline` | `0.56` | `1.00` | `none` |
| `loading` | `#FCF9F2` / `#1A2236` | `#433A31` / `#D6CEBE` | `accent.ember` | `0.84` | `0.985` | `micro` |
| `error` | `#FCF9F2` / `#1A2236` | `#852417` / `#FBAC9C` | `state.error` | `1.00` | `1.00` | `micro` |

---

### 1.5 AI 티 7종 영구 금지 안티패턴 (Anti-AI-Slop Charter)

1. **보라/네온 그라데이션 금지**: `#7C3AED`·`#EC4899` 계열 사이버/AI 그라데이션 및 글래스모피즘 블러 남용 0건.
2. **1px 회색 네모 폼 박스 적층 금지**: 밤 벼루·마루 원화 위에 카드 스택, 선형 진척 바, 동그라미 라디오, 검은 풀폭 CTA 배치 0건.
3. **시스템 기본 폰트 / 기계적 대칭 3열 카드 금지**: 반드시 `Gowun Batang`/`Cormorant Garamond` + `Pretendard` 번들 폰트와 비대칭 한지 여백 리듬 사용.
4. **누끼 콜라주 / 이질 조명 합성 금지**: 원화 픽셀 좌표(`mapArtPointToCoverViewport`) 위에 물감·빛이 스며드는 Diegetic 레이어만 허용(캐릭터 0px 가림).
5. **0ms 정적 컷 점프 금지**: 모든 상태 전이는 `MIDS_STAGING_ARCS` 3단계 아크 또는 `reduceMotion` 온기 페이드(`<= 220ms`)를 거친다.
6. **카지노 폭죽 / 스트릭 죄책감 배지 금지**: 콤보 폭죽, 연속 일수 위협 배지, 코칭 어투(`~해 보세요`), 감탄부호(`!`) 남발 0건.
7. **React Native 불법 보더 혼합 금지**: 동일 스타일 객체에 `borderWidth` + 방향별 `borderBottomWidth`/`Top`/`Left`/`Right` + `borderRadius` 혼합 0건 (`midsDriftScanner.ts` Rule 3 중첩 중괄호 마스킹 자동 차단).

---

## 2. Motion & Staging Grammar

### 2.1 한지·먹물 관성 스프링 물리 상수 (`MIDS_SPRINGS`)

TDS의 경쾌한 금융 UI 스프링보다 질량과 점성을 세분화해, 털실·먹물·돌도장·한지·등불의 고유 물성을 물리 상수로 고정한다. 모든 스프링은 `toMidsAnimatedSpringConfig()`를 통해 **`useNativeDriver: true`**로 고정된다.

| 프리셋 (`MIDS_SPRINGS`) | `stiffness` | `damping` | `mass` | `overshootClamping` | Phase 7 연동 | 물리 감각 |
|---|---:|---:|---:|:---:|---|---|
| `petSquash` | `220` | `16` | `1.00` | `false` | `petSquash` | 부피보존 스쿼시&스트레치 (털실·온기 탄성) |
| `inkRipple` | `155` | `19` | `1.15` | `false` | `inkRipple` | 점성 있는 먹물 파동과 돌벼루 무게감 |
| `sealStamp` | `290` | `20` | `0.90` | `false` | `sealStamp` | 또렷하고 절도 있는 주홍 낙관 찍기 |
| `scrollUnfold` | `165` | `22` | `1.10` | `true` | `hanjiPageUnfold` | 튐 없이 천천히 펼쳐지는 한지 두루마리 |
| `emberSettle` | `110` | `24` | `1.35` | `true` | `twilightBreath` | 호롱불·달빛이 스며드는 느린 여운 안착 |

### 2.2 표준 이징 & 전체 지속시간 테이블 (`MIDS_EASINGS` · `MIDS_DURATIONS` 전 32종)

소비자 코드에서 `duration: 240`, `duration: (300)`, `duration: +250` 같은 임의 숫자 리터럴이나 `Easing.bezier(...)` 직접 입력을 **영구 금지**한다 (`midsDriftScanner.ts` Rule 2 자동 차단).

| 이징 토큰 | Cubic-Bezier | RN 매핑 | 용도 |
|---|---|---|---|
| `hanjiOut` | `(0.22, 1.00, 0.36, 1.00)` | `Easing.out(Easing.cubic)` | 한지 크로스페이드·안착 |
| `inkSpread` | `(0.16, 0.84, 0.44, 1.00)` | `Easing.out(Easing.quad)` | 먹번짐 동심 파동 확산 |
| `sealPress` | `(0.34, 1.32, 0.64, 1.00)` | `Easing.out(Easing.back(1.32))` | 낙관·쓰다듬기 미세 탄성 |
| `breathInOut` | `(0.37, 0.00, 0.63, 1.00)` | `Easing.inOut(Easing.sin)` | 호롱불·찻김·달빛 호흡 |
| `linear` | `(0.00, 0.00, 1.00, 1.00)` | `Easing.linear` | 0ms 정지·즉시 리셋 |

| 지속시간 그룹 | 토큰 (`MIDS_DURATIONS` 전 32종 1:1 정합) | 값 (ms) |
|---|---|---:|
| 즉시/위기 정지 (1) | `instant` | `0` |
| 예비동작 Anticipation (4) | `anticipationScroll` / `anticipationQuick` / `anticipationSoft` / `anticipationSeal` | `55` / `65` / `70` / `75` |
| 작용·파동 Impact (5) | `impactSnap` / `impactSquash` / `impactScroll` / `impactEmber` / `impactWave` | `135` / `165` / `175` / `260` / `290` |
| 여운·안착 Settle (5) | `settleQuick` / `settleSoft` / `settleEmber` / `settleSeal` / `settleWave` | `140` / `190` / `240` / `250` / `320` |
| 감속 안전 폴백 (2) | `reducedFade` / `reducedFadeMax` | `180` / `220` |
| 화면/벼루 호흡 (4) | `crossfade` / `inkBloomWave` / `lanternHalf` / `inkTideHalf` | `240` / `640` / `1900` / `2100` |
| 마루 화로 환경 호흡 (6) | `steamHalf` / `steamDelay` / `moteHalfA` / `moteDelayA` / `moteHalfB` / `moteDelayB` | `2200` / `1400` / `2800` / `300` / `3200` / `1900` |
| 밤 창호지 비·바람 환경 (5) | `rainCycleA` / `rainCycleB` / `rainDelayB` / `windCycleA` / `windCycleB` | `2400` / `2900` / `700` / `4800` / `5400` |

### 2.3 3단계 서사 연출 아크 (`MIDS_STAGING_ARCS`)

모든 핵심 상호작용은 **Anticipation(예비동작) → Impact/Physics(작용·탄성·파동) → Follow-through/Settle(여운·안착)**의 3박자를 따른다. 탄성 충격 시 부피보존 법칙(`scaleX * scaleY ≈ 1.00`)을 준수하며, 드래그 이탈 취소(`onPressOut` / `onResponderTerminate`) 시 반드시 `scale(1, 1)`로 안전 복원한다.

| 아크 | 1) Anticipation (예비) | 2) Impact / Physics (작용) | 3) Follow-through / Settle (여운) |
|---|---|---|---|
| `petSquash` | 65ms · `scale(0.96, 1.0417)` · `dy -2` | 165ms · `scale(1.08, 0.9259)` · `dy +3` | 190ms · `scale(1, 1)` · 온기 잔광 |
| `inkRipple` | 70ms · `scale(0.96, 0.96)` · `dy +1` | 290ms · `scale(1.06, 0.9434)` + 동심 파동 + 붓잔상 | 320ms · `scale(1, 1)` · 먹빛 안착 |
| `sealStamp` | 75ms · `scale(0.94, 0.94)` · `dy -4` | 135ms · `scale(1.05, 0.9524)` · `dy +1` | 250ms · `scale(1, 1)` · 인주 고정 |
| `scrollUnfold` | 55ms · `scale(0.99, 0.99)` · `dy +10` | 175ms · `scale(1, 1)` · `dy +1` | 140ms · `scale(1, 1)` · 완전 평탄화 |
| `emberSettle` | 70ms · `opacity 0.78` | 260ms · `scale(1.02, 1.02)` · `opacity 1.0` | 240ms · `scale(1, 1)` · `opacity 0.90` |

### 2.4 오디오 · 햅틱 1:1 동기 매핑 표 (`MIDS_SENSORY_SYNC_MAP`)

Phase 5 [`ritualChoreography.ts`](../../apps/mobile/src/raising/ritualChoreography.ts)와 1:1 정합하며, 단일 트리거 소유자(`singleTriggerOwner: 'choreographer'`) 규율과 `VermilionSealButton`의 `skipSensory`로 **이중 햅틱 0건**을 강제한다. **K3 `109` 위기 감지 시 모든 6종 오디오·햅틱·파동은 `0ms` 즉시 정지한다.**

| MIDS 감각 이벤트 | 연출 아크 | Phase 5 `ritualId` | 오디오 에셋 | 햅틱 패턴 | K3 `109` 정지 |
|---|---|---|---|---|---:|
| `brush_pet` | `petSquash` | `brush_pet` | `pet_hum` | `double_grain` (2박자) | **0ms** |
| `ink_grind` | `inkRipple` | `ink_grind` | `ink_drop` | `stone_drag` (1박자 저항) | **0ms** |
| `hanji_line` | `scrollUnfold` | `hanji_line` | `stroke_attach` | `seal_press` (붓끝 안착) | **0ms** |
| `tea_pour` | `petSquash` | `tea_pour` | `kettle_tea` | `triple_pour` (3박자) | **0ms** |
| `seal_stamp` | `sealStamp` | `bojagi_tie` | `seal_tak` | `seal_press` (매듭/낙관) | **0ms** |
| `slumber_breath` | `emberSettle` | `night_ambience` | `eaves_rain` | `breath_shift` (미세 전환) | **0ms** |

### 2.5 `prefers-reduced-motion` / `reduceMotion` · `quietMode` · K3 `109` 안전 폴백 규격

`resolveMidsMotionSpec(arcId, { reduceMotion, quietMode, crisisActive })` 단일 함수로 모든 안전 불변식을 강제하며, 소비자 화면은 `effectiveHaptics = hapticsEnabled && inkMotionSpec.hapticsAllowed`로 햅틱 차단 계약을 1:1 동기화한다.

| 조건 | `scaleDelta` | `translateDelta` | `particlesAllowed` | `opacityDurationMs` | 오디오/햅틱 | Frame-0 플래시 |
|---|---:|---:|:---:|---:|:---:|:---:|
| 정상 (`default`) | 아크 정본 | 아크 정본 | `true` | `180ms` | 허용 | **0** |
| `quietMode: true` | 아크 정본 | 아크 정본 | `false` | `180ms` | **차단 (무음)** | **0** |
| `reduceMotion: true` | **`0`** | **`0`** | **`false`** | **`<= 220ms` (`180ms`)** | **햅틱 차단** | **0** |
| **K3 `crisisActive: true`** | **`0`** | **`0`** | **`false`** | **`0ms` (즉시 정지)** | **0ms 즉시 차단** | **0** |

---

## 3. 자동 디자인 드리프트 차단 (4대 정적 린트 규칙 — Round 2 강화)

[`midsDriftScanner.ts`](../../apps/mobile/src/design-system/midsDriftScanner.ts) 및 [`midsDriftLint.test.ts`](../../apps/mobile/src/design-system/__tests__/midsDriftLint.test.ts)가 CI/Vitest에서 4대 드리프트를 자동 적발한다.

1. **`RAW_COLOR_LITERAL` / `LEGACY_PALETTE_DRIFT`**: `midsTokens.ts` 외부의 MIDS 적용 파일에서 `#RGB/#RRGGBB`, `rgb()/rgba()`, `hsl()/hsla()`, `oklch()/oklab()` 원시 리터럴 또는 구형 팔레트(`PHASE1_PALETTE`, `PHASE2_PALETTE`, `MONG_COLORS`, `STAMP_VERMILION_HEX`) 직접 참조 0건.
2. **`MAGIC_DURATION_EASING`**: `duration: <숫자>` (`(300)`·`+250` 및 삼항 분기 `cond ? expr : 220` / `cond ? 220 : expr` 포함) 직접 리터럴 및 `Easing.bezier(...)` 직접 호출 0건 (반드시 `MIDS_DURATIONS.*` / `MIDS_STAGING_ARCS.*` 참조).
3. **`ILLEGAL_RN_BORDER_MIX`**: 중첩 객체(`shadowOffset`, `transform`) 마스킹을 통한 depth-0 직계 속성 분석으로 동일 RN 스타일 객체 내 `borderWidth` + 방향별 `border(Top|Bottom|Left|Right)Width` + `borderRadius` 혼합 0건.
4. **`UNSAFE_NATIVE_DRIVER_PROP`**: 균형 괄호/중괄호 파싱 + `toMidsAnimatedSpringConfig(...)` 헬퍼 인식 + 3-hop 보간 별칭 추적으로 `useNativeDriver: true`에 `backgroundColor`, `borderWidth`, `width`, `height`, `padding` 등 비호환 속성 바인딩 0건.

---

## 4. MIDS v1.1 이관 부록 (`MIDS_VERSION = '1.1.0'` — Phase 1/8/9 잔여 5화면 전면 편입)

MIDS v1.0의 Blind Spot으로 남겨두었던 Phase 1/2/6/7/9 핵심 5개 화면·오버레이(`MaruHomeView.tsx`, `NightHanjiSlumberView.tsx`, `HanjiDreamPostcardSheet.tsx`, `HanjiMemoryArchiveSheet.tsx`, `LivingStagingOverlay.tsx`)를 MIDS v1.1 SSOT로 전면 이관하고 `midsDriftLint.test.ts` 강제 감사 대상에 편입했다.

### 4.1 MIDS v1.1 신규 리빙 모션 앰비언트 토큰 16종 (`MIDS_COLORS[mode].ambient.*`)

기존 v1.0 84종에 리빙 모션 오버레이용 8역할 × 2테마(16종)를 추가해 총 **100/100 컬러 토큰**의 sRGB↔OKLCH 정합(`max ΔL = 0.000050`, `max ΔH = 0.0050°`)을 Python으로 검증했다.

| 토큰 키 (`ambient.*`) | Light Hanji RGBA | Light OKLCH | Dark Night Ink RGBA | Dark OKLCH | 용도 |
|---|---|---|---|---|---|
| `petWarmthFill` | `rgba(244, 214, 166, 0.52)` | `oklch(0.8896 0.0707 79.29 / 0.52)` | `rgba(227, 191, 133, 0.36)` | `oklch(0.8227 0.0854 79.05 / 0.36)` | 몽망이 쓰다듬기 온기 아우라 채움 |
| `petWarmthBorder` | `rgba(232, 185, 120, 0.45)` | `oklch(0.8137 0.0987 74.66 / 0.45)` | `rgba(227, 191, 133, 0.32)` | `oklch(0.8227 0.0854 79.05 / 0.32)` | 몽망이 온기 아우라 테두리 |
| `teaWarmthHalo` | `rgba(240, 216, 178, 0.44)` | `oklch(0.8925 0.0566 79.23 / 0.44)` | `rgba(243, 237, 224, 0.10)` | `oklch(0.9473 0.0184 86.15 / 0.10)` | 다과 찻향 확산 후광 (Dark 3중 알파 피크 AAA 보장) |
| `recoilInkWisp` | `rgba(43, 36, 30, 0.24)` | `oklch(0.2662 0.0152 62.71 / 0.24)` | `rgba(243, 237, 224, 0.26)` | `oklch(0.9473 0.0184 86.15 / 0.26)` | 귀 반동 먹선 잔상(48ms 지연) |
| `recoilInkWispSoft` | `rgba(43, 36, 30, 0.22)` | `oklch(0.2662 0.0152 62.71 / 0.22)` | `rgba(243, 237, 224, 0.22)` | `oklch(0.9473 0.0184 86.15 / 0.22)` | 붓꼬리 반동 잔상(88ms 지연) |
| `bojagiClothFill` | `rgba(182, 134, 96, 0.34)` | `oklch(0.6581 0.0790 59.20 / 0.34)` | `rgba(227, 191, 133, 0.28)` | `oklch(0.8227 0.0854 79.05 / 0.28)` | 보자기 4모서리 천 접힘 채움 |
| `bojagiClothBorder` | `rgba(133, 38, 24, 0.28)` | `oklch(0.4160 0.1321 31.34 / 0.28)` | `rgba(250, 169, 154, 0.30)` | `oklch(0.8098 0.0988 30.90 / 0.30)` | 보자기 모서리 인주 경계 |
| `sealBleedWash` | `rgba(133, 38, 24, 0.14)` | `oklch(0.4160 0.1321 31.34 / 0.14)` | `rgba(250, 169, 154, 0.16)` | `oklch(0.8098 0.0988 30.90 / 0.16)` | 주홍 낙관 먹번짐 링 내부 워시 |

### 4.2 MIDS v1.1 신규 지속시간 토큰 10종 (`MIDS_DURATIONS` 총 32종 → 42종)

| 지속시간 토큰 (`MIDS_DURATIONS.*`) | 값 (ms) | 사용처 (`LivingStagingOverlay.tsx` / `HanjiMemoryArchiveSheet.tsx`) |
|---|---:|---|
| `auraSettleTail` | `80` | 쓰다듬기 온기 아우라 소멸 여운 가산치 |
| `bojagiDepartDelay` | `110` | 보자기 출발 부상 지연 |
| `staggerReducedCap` | `200` | 한지 카드 스태거 감속 상한 및 기본 fallback |
| `earRecoilSettle` | `210` | 귀 반동 원위치 복귀 |
| `refreshmentHaloRise` | `220` | 다과 찻향 후광 상승 |
| `tailRecoilSettle` | `250` | 붓꼬리 반동 원위치 복귀 |
| `bojagiDepartSettle` | `260` | 보자기 출발 부상 안착 |
| `bojagiDepartLift` | `280` | 보자기 출발 부상 상승 |
| `refreshmentHaloFade` | `340` | 다과 찻향 후광 소멸 |
| `diurnalBreathHalfMin` | `800` | 낮→황혼→밤 호흡 반주기 최솟값 |

### 4.3 Phase 1/8/9 잔여 5화면 전면 이관 요약 표

| 대상 화면 (`apps/mobile/src/`) | Fail-Before-Fix RED | MIDS v1.1 GREEN | 핵심 이관 내역 |
|---|---:|---:|---|
| `screens/phase1/MaruHomeView.tsx` | **43건** | **0건** | `PHASE1_PALETTE`·`STAMP_VERMILION_HEX` 전수 제거, `MIDS_COLORS`/`MIDS_STONE_INKS.indigo`/`getHanjiDepthStyles(mode)` 양테마 지원, `reduceMotion` 햅틱 계약 단일화 |
| `screens/phase2/NightHanjiSlumberView.tsx` | **23건** | **0건** | `PHASE2_PALETTE` 전수 제거, `INK_STONE_CATALOG.inkHex` → `getMidsStoneInk(stoneId, mode)` AAA 전환, `MIDS_COMPONENT_STATES.disabled.opacity` 적용, `Phase1RaisingShell` `nightThemeMode` 직결 |
| `raising/HanjiDreamPostcardSheet.tsx` | **24건** | **0건** | 원시 Hex 7건(`#6B5B4B`/`#8E2A1C`/`#FAF6EE`)·`PHASE1_PALETTE` 17건 제거, `border.default`(SC 1.4.11 `4.51:1` Light / `5.51:1` Dark) · `accent.vermilion` · `ink.onAccent` · `resolveMidsEasingFn('hanjiOut')` 적용 |
| `raising/HanjiMemoryArchiveSheet.tsx` | **58건** | **0건** | `PHASE1_PALETTE`·`STAMP_VERMILION_HEX` 전수 제거, K3 `109` 버튼 `state.crisis109`+`ink.onAccent`(`15.86:1` Light / `15.20:1` Dark AAA), `MIDS_DURATIONS.staggerReducedCap` 및 양테마 지원 |
| `raising/LivingStagingOverlay.tsx` | **19건** | **0건** | 원시 `rgba` 11건·`STAMP_VERMILION_HEX` 2건·매직 duration 6건 전수 제거, `MIDS_COLORS[mode].ambient.*`·`formatMidsRgba`·`MIDS_DURATIONS.*`·`resolveMidsEasingFn` 완전 이관 |
| **합계 (5화면)** | **167건 RED** | **0건 GREEN** | **OKLCH 100/100 PASS · 2중 알파 WCAG 2.1 248/248 PASS (`0 FAIL`)** |

---

## 5. MIDS v1.2 이관 부록 (`MIDS_VERSION = '1.2.0'` — 잔여 5개 보조 시트 + Sprint 2 Low 3건 + `mongmang.ink` 웹 정합)

MIDS v1.1 이후 남아있던 5개 보조 시트·서브화면(`BojagiOutingView.tsx`, `InkSealAlbumSheet.tsx`, `RefreshmentCareSheet.tsx`, `GrowthBranchesView.tsx`, `FirstMeetingScrollOverlay.tsx`)을 MIDS v1.2 SSOT로 전면 이관하여 모바일 Phase 1~9 전 13개 라이브 감사 파일 드리프트 **0건**을 완결하고, Sprint 2 QA 경미 관찰 3건(`L-1` 멀티라인 삼항·`Animated.delay` 스캐너 보강, `L-2` `MaruAmbientCraftLayer`/`SlumberAtmosphereLayer` `themeMode` 연동, `L-3` `Phase1RaisingShell` 전역 `themeMode` 전파 및 `HanjiMemoryArchiveSheet` 3px 장식 바 테마 동기화)을 일괄 해소했다. 동시에 공식 웹 `mongmang.ink`(`apps/web-static`)의 Light Hanji / Dark Night Ink OKLCH 컬러와 모션 타이밍·이징을 MIDS v1.2 SSOT와 1:1 정합시켰다.

### 5.1 MIDS v1.2 신규 두루마리 공예 앰비언트 토큰 10종 (`MIDS_COLORS[mode].ambient.*` · 총 100 → 110종)

| 토큰 키 (`ambient.*`) | Light Hanji Hex / RGBA | Light OKLCH | Dark Night Ink Hex / RGBA | Dark OKLCH | 용도 |
|---|---|---|---|---|---|
| `scrollRollerWood` | `#6B4A2E` | `oklch(0.4387 0.0613 60.52)` | `#82603E` | `oklch(0.5160 0.0658 65.49)` | 첫 만남 한지 두루마리 목재 축 |
| `scrollRollerCap` | `#9E7340` | `oklch(0.5880 0.0868 69.45)` | `#B88E56` | `oklch(0.6744 0.0893 73.29)` | 두루마리 축 양끝 금빛 마개 |
| `mongCheekBlush` | `#C96D57` | `oklch(0.6348 0.1217 34.48)` | `#E08974` | `oklch(0.7165 0.1116 34.37)` | 첫 만남 몽망이 미세 온기 홍조 |
| `scrollRippleWash` | `rgba(214, 154, 74, 0.14)` | `oklch(0.7290 0.1201 71.69 / 0.14)` | `rgba(227, 191, 133, 0.18)` | `oklch(0.8227 0.0854 79.05 / 0.18)` | 첫 쓰다듬기 먹물 파동 링 내부 워시 |
| `scrollStageAura` | `rgba(232, 185, 120, 0.18)` | `oklch(0.8137 0.0987 74.66 / 0.18)` | `rgba(227, 191, 133, 0.16)` | `oklch(0.8227 0.0854 79.05 / 0.16)` | 첫 만남 원형 한지 무대 햇살 아우라 |

### 5.2 MIDS v1.2 신규 지속시간 토큰 15종 (`MIDS_DURATIONS` 총 42종 → 57종)

| 지속시간 토큰 (`MIDS_DURATIONS.*`) | 값 (ms) | 사용처 (모바일 보조 시트 / `mongmang.ink` 웹) |
|---|---:|---|
| `webCopyRetrigger` | `20` | `mongmang.ink` `/recruit/` 초대 복사 연타 시 SVG 스트로크 재트리거 틱 |
| `scrollExitDelayReduced` | `30` | `FirstMeetingScrollOverlay` 감속 모드 퇴장 페이드 지연 |
| `scrollStretchDelay` | `80` | `FirstMeetingScrollOverlay` 1단계 기지개 시작 오프셋 |
| `scrollExitDelayNormal` | `120` | `FirstMeetingScrollOverlay` 일반 모드 퇴장 페이드 지연 |
| `scrollExitFadeMin` | `120` | `FirstMeetingScrollOverlay` 퇴장 페이드 최소 시간 하한 |
| `refreshmentOfferSettle` | `210` | `RefreshmentCareSheet` 다과 제공 스프링 이후 안착 |
| `scrollEarPerkRise` | `210` | `FirstMeetingScrollOverlay` 1단계 귀 쫑긋 상승 |
| `scrollTeaBounceRise` | `210` | `FirstMeetingScrollOverlay` 3단계 유자차 탄성 상승 |
| `scrollEarPerkSettle` | `240` | `FirstMeetingScrollOverlay` 1단계 귀 안착 |
| `scrollTeaBounceSettle` | `260` | `FirstMeetingScrollOverlay` 3단계 유자차 탄성 안착 |
| `webCopyCheckDraw` | `340` | `mongmang.ink` `/recruit/` 체크마크 SVG `stroke-dashoffset` 드로우 |
| `webHeroCooldown` | `420` | `mongmang.ink` 히어로 `petSquash` 3단계 합(`65+165+190ms`) 쿨다운 |
| `webRevealFade` | `520` | `mongmang.ink` 한지 카드 IntersectionObserver 스크롤 리빌 |
| `webToastReset` | `2800` | `mongmang.ink` `/recruit/` 복사 완료 토스트 유지 시간 |
| `webGreetingHold` | `4600` | `mongmang.ink` 히어로 몽망이 5종 인사 말풍선 유지 시간 |

### 5.3 잔여 5개 보조 시트 전면 이관 요약 표

| 대상 화면 (`apps/mobile/src/`) | Fail-Before-Fix RED | MIDS v1.2 GREEN | 핵심 이관 내역 |
|---|---:|---:|---|
| `screens/phase1/BojagiOutingView.tsx` | **52건** | **0건** | `BojagiOutingView` + `OutingReturnPostcardView` 양테마 지원, `PHASE1_PALETTE`·`STAMP_VERMILION_HEX` 제거, `getHanjiDepthStyles(mode)`·`border.default`(SC 1.4.11)·`effectiveHaptics` 정합 |
| `screens/phase1/InkSealAlbumSheet.tsx` | **29건** | **0건** | `spec.inkHex` → `paletteToken` 기반 양테마 AAA 먹빛(`8.52:1~15.86:1`), 원시 `rgba` 제거, 빈 자리 `surface.inkwell`+`border.default` 전환 |
| `screens/phase1/RefreshmentCareSheet.tsx` | **18건** | **0건** | 매직 `duration: 210` → `MIDS_DURATIONS.refreshmentOfferSettle`, 원시 `rgba` → `ambient.teaWarmthHalo`, 양테마 `surface.overlay` 정합 |
| `screens/phase1/GrowthBranchesView.tsx` | **33건** | **0건** | `PHASE1_BRANCH_COLORS`·`PHASE1_PALETTE` 제거 → `MIDS_STONE_INKS[mode]`/`accent.vermilion` 양테마 매핑, 친밀도 도트·전환 버튼 `border.default`(SC 1.4.11) |
| `raising/FirstMeetingScrollOverlay.tsx` | **28건** | **0건** | `FIRST_MEETING_PALETTE`를 `MIDS_COLORS` SSOT 파생 구조로 전환(하위호환 export 유지), 매직 duration·`Animated.delay` 8건 → `MIDS_DURATIONS.*`, `resolveMidsEasingFn('hanjiOut')`, StrictMode·R2-M1·`locale='en'` 100% 무회귀 |
| **합계 (잔여 5시트 / 전 13파일)** | **160건 RED** | **0건 GREEN** | **OKLCH 110/110 PASS · 2중 알파 WCAG 2.1 전수 PASS (`0 FAIL`)** |

### 5.4 `mongmang.ink` (`apps/web-static`) MIDS v1.2 OKLCH & 모션 1:1 정합표

[`apps/web-static/scripts/mids-web-tokens.mjs`](../../apps/web-static/scripts/mids-web-tokens.mjs)와 [`apps/web-static/__tests__/mids-web-parity.test.mjs`](../../apps/web-static/__tests__/mids-web-parity.test.mjs)가 `midsTokens.ts`·`midsMotion.ts`와 웹 산출물 간 1:1 정합을 CI에서 자동 강제한다(이관 전 **342건 RED** → 이관 후 **0건 GREEN**).

| CSS 커스텀 프로퍼티 / JS 상수 | MIDS SSOT 키 | Light Hanji 값 (sRGB · OKLCH) | Dark Night Ink 값 (sRGB · OKLCH) |
|---|---|---|---|
| `--paper` / `--paper-oklch` / `theme-color` | `surface.paper` | `#F6F0E4` · `oklch(0.9565 0.0172 84.59)` | `#121826` · `oklch(0.2103 0.0294 266.12)` |
| `--paper-deep` / `--paper-deep-oklch` | `surface.inkwell` | `#EFE7D9` · `oklch(0.9305 0.0206 81.78)` | `#0C101B` · `oklch(0.1748 0.0238 268.54)` |
| `--card` / `--card-oklch` | `surface.hanjiCard` | `#FCF9F2` · `oklch(0.9825 0.0098 87.47)` | `#1A2236` · `oklch(0.2546 0.0397 266.94)` |
| `--ink` / `--ink-oklch` | `ink.primary` | `#1F1B18` · `oklch(0.2256 0.0085 59.21)` | `#F3EDE0` · `oklch(0.9473 0.0184 86.15)` |
| `--soft` / `--soft-oklch` | `ink.secondary` | `#433A31` · `oklch(0.3550 0.0197 67.12)` | `#D6CEBE` · `oklch(0.8535 0.0235 84.59)` |
| `--muted` / `--muted-oklch` | `ink.muted` | `#51463C` · `oklch(0.4022 0.0221 64.42)` | `#CAC1B0` · `oklch(0.8136 0.0254 83.41)` |
| `--line` | `border.rule` | `rgba(43,36,30,.28)` | `rgba(243,237,224,.22)` |
| `--ui-border` / `--ui-border-oklch` | `border.default` | `#7A6D5E` · `oklch(0.5425 0.0279 71.17)` | `#8A93A6` · `oklch(0.6623 0.0301 265.35)` |
| `--seal` / `--seal-oklch` | `accent.vermilion` | `#852618` · `oklch(0.4160 0.1321 31.34)` | `#FAA99A` · `oklch(0.8098 0.0988 30.90)` |
| `--focus` / `--focus-oklch` | `accent.ember` | `#663F0E` · `oklch(0.4049 0.0814 66.72)` | `#E3BF85` · `oklch(0.8227 0.0854 79.05)` |
| `--pine` / `--pine-oklch` | `accent.pine` | `#234D41` · `oklch(0.3860 0.0518 172.55)` | `#8CD1BA` · `oklch(0.8082 0.0772 171.38)` |
| `--ease-hanji` / `--ease-ink` / `--ease-seal` | `MIDS_EASINGS` | `cubic-bezier(.22,1,.36,1)` / `(.16,.84,.44,1)` / `(.34,1.32,.64,1)` | 동일 |
| `hero-staging.js` `T.{a,i,s,cd,r,h,t,re}` | `MIDS_DURATIONS` | `65 / 165 / 190 / 420 / 640 / 4600 / 2800 / 20 ms` | 동일 (`<= 12,288B`) |
