// 3D 부클 플러시 몽망이 8포즈 · 서실 소품 6종 · 뭉실단 4친구 공식 에셋 레지스트리(v2.0.0).
// - require()는 지연 함수 내부에 두어 Node/Vitest 테스트 환경에서도 안전하게 임포트된다.
// - 폭솜(poksom)은 정면 기준 왼쪽 귀가 접힌 해부학이 정본이므로 좌우반전(scaleX < 0)을 절대 금지한다.
// - 금지 에셋(dotolryeong-12/07.png, kongsut-12/11.png)은 일절 번들에 포함하지 않는다.
import type { ImageSourcePropType } from 'react-native';

export const PLUSH_POSE_IDS = [
  '01-idle-welcome',
  '02-happy-smile',
  '03-eat-snack',
  '04-pet-purr',
  '05-day-nap',
  '06-walk-bundle',
  '07-ink-cheer',
  '08-night-sleep',
] as const;

export type PlushPoseId = (typeof PLUSH_POSE_IDS)[number];

export const STUDY_PROP_IDS = [
  'tool-inkstone',
  'tool-brush',
  'snack-gotgam',
  'snack-yakgwa',
  'snack-yuja-tea',
  'prop-moon-lantern',
] as const;

export type StudyPropId = (typeof STUDY_PROP_IDS)[number];

export const MUNGSIL_FRIEND_IDS = ['poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const;
export type MungsilFriendId = (typeof MUNGSIL_FRIEND_IDS)[number];

export function getPlushPoseSource(id: PlushPoseId): ImageSourcePropType {
  switch (id) {
    case '01-idle-welcome':
      return require('../../assets/plush/poses/01-idle-welcome.png') as ImageSourcePropType;
    case '02-happy-smile':
      return require('../../assets/plush/poses/02-happy-smile.png') as ImageSourcePropType;
    case '03-eat-snack':
      return require('../../assets/plush/poses/03-eat-snack.png') as ImageSourcePropType;
    case '04-pet-purr':
      return require('../../assets/plush/poses/04-pet-purr.png') as ImageSourcePropType;
    case '05-day-nap':
      return require('../../assets/plush/poses/05-day-nap.png') as ImageSourcePropType;
    case '06-walk-bundle':
      return require('../../assets/plush/poses/06-walk-bundle.png') as ImageSourcePropType;
    case '07-ink-cheer':
      return require('../../assets/plush/poses/07-ink-cheer.png') as ImageSourcePropType;
    case '08-night-sleep':
      return require('../../assets/plush/poses/08-night-sleep.png') as ImageSourcePropType;
  }
}

export function getStudyPropSource(id: StudyPropId): ImageSourcePropType {
  switch (id) {
    case 'tool-inkstone':
      return require('../../assets/plush/props/tool-inkstone.png') as ImageSourcePropType;
    case 'tool-brush':
      return require('../../assets/plush/props/tool-brush.png') as ImageSourcePropType;
    case 'snack-gotgam':
      return require('../../assets/plush/props/snack-gotgam.png') as ImageSourcePropType;
    case 'snack-yakgwa':
      return require('../../assets/plush/props/snack-yakgwa.png') as ImageSourcePropType;
    case 'snack-yuja-tea':
      return require('../../assets/plush/props/snack-yuja-tea.png') as ImageSourcePropType;
    case 'prop-moon-lantern':
      return require('../../assets/plush/props/prop-moon-lantern.png') as ImageSourcePropType;
  }
}

export function getFriendPoseSource(id: MungsilFriendId, variant: 'welcome' | 'secondary' = 'welcome'): ImageSourcePropType {
  if (id === 'poksom') {
    return (variant === 'secondary'
      ? require('../../assets/plush/friends/poksom-snack.png')
      : require('../../assets/plush/friends/poksom-welcome.png')) as ImageSourcePropType;
  }
  if (id === 'jolgu') {
    return (variant === 'secondary'
      ? require('../../assets/plush/friends/jolgu-snack.png')
      : require('../../assets/plush/friends/jolgu-welcome.png')) as ImageSourcePropType;
  }
  if (id === 'ppogwin') {
    return (variant === 'secondary'
      ? require('../../assets/plush/friends/ppogwin-snack.png')
      : require('../../assets/plush/friends/ppogwin-welcome.png')) as ImageSourcePropType;
  }
  return (variant === 'secondary'
    ? require('../../assets/plush/friends/dotolryeong-cozy.png')
    : require('../../assets/plush/friends/dotolryeong-welcome.png')) as ImageSourcePropType;
}

export interface MungsilFriendAssetMeta {
  readonly id: MungsilFriendId;
  readonly nameKey: 'dayStudio.friend.poksom' | 'dayStudio.friend.jolgu' | 'dayStudio.friend.ppogwin' | 'dayStudio.friend.dotolryeong';
  readonly surfaceColor: string;
  readonly lipColor: string;
  readonly badgeColor: string;
  readonly sealColor: string;
  /** 폭솜은 정면 기준 왼쪽 귀 접힘이 정본이므로 좌우반전 절대 금지 */
  readonly allowHorizontalFlip: boolean;
}

export const MUNGSIL_FRIENDS: Readonly<Record<MungsilFriendId, MungsilFriendAssetMeta>> = {
  poksom: {
    id: 'poksom',
    nameKey: 'dayStudio.friend.poksom',
    surfaceColor: '#FCF8F2',
    lipColor: '#DFCFC0',
    badgeColor: '#D8847B',
    sealColor: '#D8847B',
    allowHorizontalFlip: false,
  },
  jolgu: {
    id: 'jolgu',
    nameKey: 'dayStudio.friend.jolgu',
    surfaceColor: '#F8F1E4',
    lipColor: '#D4B595',
    badgeColor: '#9F6F47',
    sealColor: '#9F6F47',
    allowHorizontalFlip: true,
  },
  ppogwin: {
    id: 'ppogwin',
    nameKey: 'dayStudio.friend.ppogwin',
    surfaceColor: '#F4F5F7',
    lipColor: '#BFC2C8',
    badgeColor: '#C89328',
    sealColor: '#C89328',
    allowHorizontalFlip: true,
  },
  dotolryeong: {
    id: 'dotolryeong',
    nameKey: 'dayStudio.friend.dotolryeong',
    surfaceColor: '#FAF6F0',
    lipColor: '#C8AC94',
    badgeColor: '#7A4B2B',
    sealColor: '#7A4B2B',
    allowHorizontalFlip: true,
  },
};

/** 금지된 폐기 에셋 목록 — 테스트에서 번들 부재를 강제 검증한다 */
export const BANNED_PLUSH_FILES = ['dotolryeong-12/07.png', 'kongsut-12/11.png'] as const;

/** 폭솜을 포함한 친구 이미지의 안전한 가로 스케일 산출 — 폭솜은 음수(좌우반전) 절대 금지 */
export function safeFriendScaleX(friendId: MungsilFriendId, requestedScaleX = 1): number {
  const safe = Number.isFinite(requestedScaleX) && requestedScaleX !== 0 ? requestedScaleX : 1;
  if (!MUNGSIL_FRIENDS[friendId].allowHorizontalFlip) {
    return Math.abs(safe);
  }
  return safe;
}
