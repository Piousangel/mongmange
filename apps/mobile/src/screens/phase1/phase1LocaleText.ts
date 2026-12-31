// Phase 1 EN/KO 콘텐츠 현지화 어댑터(M-2 한·영 혼용 0% 보장).
// - ko 로캘은 raising 코어 정본(raisingContent.data.json)을 그대로 반환한다.
// - en 로캘은 모든 이름·역할·대사·다과·돌보기·소품·엽서·기념품·성장 분기를 순수 영어로 반환한다(QA-3 금지어 · 느낌표 · 한글 0건).
import type { Locale } from '../../i18n';
import {
  BOJAGI_PROPS,
  GENTLE_CARE_CATALOG,
  GROWTH_BRANCHES,
  MUNGSIL_CAST,
  OUTING_DESTINATIONS,
  REFRESHMENT_CATALOG,
  getFriendVisitContent,
  getRaisingActionSpec,
  type BojagiPropId,
  type GentleCareId,
  type GrowthBranchId,
  type GrowthStageId,
  type MungsilCastId,
  type MungsilVisitorId,
  type OutingDestinationId,
  type OutingPhase,
  type OutingPostcardId,
  type OutingPostcardSpec,
  type OutingSouvenirId,
  type OutingSouvenirSpec,
  type RaisingActionId,
  type RefreshmentId,
  type ResolvedGrowthState,
} from '../../raising';

const EN_CAST_NAMES: Readonly<Record<MungsilCastId, string>> = {
  mongmang: 'Mongmangi',
  poksom: 'Poksom',
  jolgu: 'Jolgu',
  ppogwin: 'Ppogwin',
  dotolryeong: 'Dotolryeong',
};

const EN_VISITOR_ROLES: Readonly<Record<MungsilVisitorId, string>> = {
  poksom: 'Yuja Tea & Bojagi Neighbor',
  jolgu: 'Sunlit Veranda Nap Pal',
  ppogwin: 'Scenic Postcard Courier',
  dotolryeong: 'Season & Tea Leaf Keeper',
};

const EN_VISITOR_LINES: Readonly<Record<MungsilVisitorId, readonly string[]>> = {
  poksom: [
    'Brought a warm cup of yuja tea.',
    'Tied a fresh knot on the bojagi.',
    'Soft sunlight rests at the veranda edge.',
    'Set a warm teacup down for you first.',
    'Sweet yuja peel scent drifts across the floor.',
    'Folded each corner of the cloth with care.',
  ],
  jolgu: [
    'The sunlit cushion feels so warm.',
    'Resting with closed eyes for a spell.',
    'A gentle breeze drifts past the eaves.',
    'Afternoon daylight lingers on the cushion.',
    'Unhurried breaths drift softly along the wood.',
    'Counting slow cloud shadows across the yard.',
  ],
  ppogwin: [
    'Brought quiet news from the far river.',
    'The crisp air feels clear today.',
    'Stopped by the veranda again today.',
    'Folded distant sea breeze inside this pouch.',
    'Saved one quiet note from the pine grove.',
    'Sunlight along the stone wall still feels warm.',
  ],
  dotolryeong: [
    'Morning dew rests on the acorn cap.',
    'Slowly steeped tea turns clearer.',
    'Eaves shadows grow softly longer.',
    'Seasonal light filters through the paper lattice.',
    'A hint of pine needle rests in the warm cup.',
    'Brought quiet stillness from the old forest.',
  ],
};

const EN_VISITOR_REACTIONS: Readonly<Record<MungsilVisitorId, Readonly<Record<RefreshmentId, string>>>> = {
  poksom: {
    yuja_tea: 'The yuja aroma feels bright today.',
    yakgwa: 'Sunlight lingers on each honey bite.',
    gotgam: 'Persimmon color glows like sunset.',
    warm_rice_cake: 'Warmth rises softly from the rice cake.',
  },
  jolgu: {
    yuja_tea: 'Warm steam makes my eyelids droop.',
    yakgwa: 'Sweet honey scent feels so cozy.',
    gotgam: 'Gentle quiet settles on the floor.',
    warm_rice_cake: 'Resting right beside the warm tray.',
  },
  ppogwin: {
    yuja_tea: 'Warm yuja tea suits a cool breeze.',
    yakgwa: 'Honey pastry tastes sweet after travel.',
    gotgam: 'Dried persimmon smells like hills.',
    warm_rice_cake: 'Soft steam drifts like light clouds.',
  },
  dotolryeong: {
    yuja_tea: 'Golden yuja light rests in the cup.',
    yakgwa: 'Fine pastry folds resemble petals.',
    gotgam: 'A shade dried slowly by autumn wind.',
    warm_rice_cake: 'Pale mist rises like forest fog.',
  },
};

const EN_REFRESHMENTS: Readonly<
  Record<RefreshmentId, { readonly name: string; readonly description: string; readonly reaction: string }>
> = {
  yuja_tea: {
    name: 'Yuja Tea',
    description: 'Warm teacup steeped with bright yuja peel',
    reaction: 'Yuja aroma drifts across the veranda.',
  },
  yakgwa: {
    name: 'Honey Yakgwa',
    description: 'Delicate layered Korean honey pastry',
    reaction: 'Gentle honey scent lingers softly.',
  },
  gotgam: {
    name: 'Persimmon',
    description: 'Wind-dried crimson autumn persimmon',
    reaction: 'Autumn sunlight lingers in each note.',
  },
  warm_rice_cake: {
    name: 'Rice Cake',
    description: 'Warm steamed rice cake with light mist',
    reaction: 'Warm steam reaches the tip of the nose.',
  },
};

const EN_CARE: Readonly<
  Record<GentleCareId, { readonly name: string; readonly description: string; readonly reaction: string }>
> = {
  brush_fur: {
    name: 'Brush Fur',
    description: 'Smooth the dark ink coat slowly',
    reaction: 'The brush tail feels soft and neat.',
  },
  pat_head: {
    name: 'Gentle Pat',
    description: 'Rest a warm hand between round ears',
    reaction: 'Quiet warmth passes from fingertips.',
  },
};

const EN_PROPS: Readonly<Record<BojagiPropId, string>> = {
  hanji_lantern: 'Hanji Lantern',
  bamboo_brush: 'Travel Brush',
  camellia_ribbon: 'Camellia Ribbon',
  river_compass: 'Brass Compass',
};

const EN_DESTINATIONS: Readonly<Record<OutingDestinationId, { readonly name: string; readonly region: string }>> = {
  gyeongju: { name: 'Cheomseongdae Starlight Path', region: 'Gyeongju' },
  andong: { name: 'Hahoe Mist River Path', region: 'Andong' },
  jeju: { name: 'Camellia Stone Wall Path', region: 'Seogwipo, Jeju' },
};

const EN_OUTING_QUIET: Readonly<Record<OutingPhase, string>> = {
  home: 'A folded bojagi rests on the veranda.',
  traveling: 'Walking slowly and gathering quiet views.',
  ready_to_claim: 'Returned to the veranda with a bojagi.',
  claimed: 'Tucked the postcard inside the hanji box.',
};

const EN_POSTCARDS: Readonly<
  Record<OutingPostcardId, { readonly title: string; readonly lines: readonly [string, string] }>
> = {
  gyeongju_pc_1: {
    title: 'First Star over Cheomseongdae',
    lines: [
      'Stars settle above the stone tower past the wall,',
      'And evening dew lingers on the bojagi knot.',
    ],
  },
  gyeongju_pc_2: {
    title: 'Ink Scent in Banwolseong Pines',
    lines: [
      'On a day when old pine shadows stretch long,',
      'Quiet Gyeongju wind curls around each step.',
    ],
  },
  andong_pc_1: {
    title: 'Nakdong River Mist Pier',
    lines: [
      'Soft river mist rises beyond the Hahoe sandbar,',
      'And river murmurs soak into the hanji edge.',
    ],
  },
  andong_pc_2: {
    title: 'Rest Beneath Buyongdae Eaves',
    lines: [
      'Gazing down over the winding silver river,',
      'We folded a pinch of pine breeze in cloth.',
    ],
  },
  jeju_pc_1: {
    title: 'Crimson Camellia by the Wall',
    lines: [
      'Camellia blossoms bow beside dark basalt stone,',
      'Leaving crimson glow at the end of sea wind.',
    ],
  },
  jeju_pc_2: {
    title: 'Citrus Afternoon by the Oreum',
    lines: [
      'Following the low stone path at an easy pace,',
      'Jeju sunlight lingered softly in the pocket.',
    ],
  },
};

const EN_SOUVENIRS: Readonly<Record<OutingSouvenirId, { readonly name: string; readonly loreLine: string }>> = {
  souvenir_gyeongju_paperweight: {
    name: 'Gyeongju Starlight Inkstone Weight',
    loreLine: 'A small dark stone weight touched by starlight.',
  },
  souvenir_andong_lantern: {
    name: 'Hahoe River Mist Lantern',
    loreLine: 'A gentle paper lantern swaying in river breeze.',
  },
  souvenir_jeju_coaster: {
    name: 'Jeju Camellia Basalt Coaster',
    loreLine: 'A basalt tea coaster resting a crimson petal.',
  },
};

const EN_GROWTH_STAGE1_TITLE = 'Morning Inkdrop Mongmangi';

const EN_BRANCH_META: Readonly<
  Record<
    GrowthBranchId,
    {
      readonly stage2Title: string;
      readonly stage3Title: string;
      readonly knotLabel: string;
      readonly stage2Decorations: readonly string[];
      readonly stage3Decorations: readonly string[];
    }
  >
> = {
  amber_teahouse: {
    stage2Title: 'Amber Teahouse Mongmangi',
    stage3Title: 'Four-Season Teahouse Mongmangi',
    knotLabel: 'Amber Plum Knot',
    stage2Decorations: ['Linen Apron', 'Yuja Teapot'],
    stage3Decorations: ['Linen Apron', 'Yuja Teapot', 'Brass Cup Tray'],
  },
  celadon_wanderer: {
    stage2Title: 'Celadon Wanderer Mongmangi',
    stage3Title: 'Eight-Province Bojagi Mongmangi',
    knotLabel: 'Celadon Butterfly Knot',
    stage2Decorations: ['Celadon Bojagi Knot', 'Travel Brush'],
    stage3Decorations: ['Celadon Bojagi Knot', 'Travel Brush', 'Bamboo Bell'],
  },
  plum_poet: {
    stage2Title: 'Plum Poet Mongmangi',
    stage3Title: 'Hanji Plum Poet Mongmangi',
    knotLabel: 'Vermilion Blossom Knot',
    stage2Decorations: ['Plum Branch', 'Hanji Scroll'],
    stage3Decorations: ['Plum Branch', 'Hanji Scroll', 'Vermilion Seal Pouch'],
  },
  indigo_stargazer: {
    stage2Title: 'Indigo Stargazer Mongmangi',
    stage3Title: 'Moonlight Study Stargazer',
    knotLabel: 'Indigo Crescent Knot',
    stage2Decorations: ['Hanji Lantern', 'Star Paperweight'],
    stage3Decorations: ['Hanji Lantern', 'Star Paperweight', 'Silver Star Map Box'],
  },
};

export function localizeCastName(id: MungsilCastId, locale: Locale): string {
  return locale === 'en' ? EN_CAST_NAMES[id] : MUNGSIL_CAST[id].name;
}

export function localizeVisitorRole(id: MungsilVisitorId, locale: Locale): string {
  return locale === 'en' ? EN_VISITOR_ROLES[id] : MUNGSIL_CAST[id].role;
}

export function localizeVisitorGreeting(id: MungsilVisitorId, koLine: string, locale: Locale): string {
  if (locale !== 'en') return koLine;
  const idx = MUNGSIL_CAST[id].signatureLines.indexOf(koLine);
  const enLines = EN_VISITOR_LINES[id];
  return enLines[idx >= 0 ? idx : 0] ?? enLines[0]!;
}

export function localizeVisitorSignatureLine(
  id: MungsilVisitorId,
  index: number,
  locale: Locale,
): string {
  const koLines = MUNGSIL_CAST[id].signatureLines;
  const safeIdx = Math.abs(Math.floor(index)) % koLines.length;
  if (locale !== 'en') return koLines[safeIdx] ?? koLines[0]!;
  const enLines = EN_VISITOR_LINES[id];
  return enLines[safeIdx] ?? enLines[0]!;
}

export function localizeDestinationCompanions(
  destId: OutingDestinationId,
  locale: Locale,
): string {
  const pool = OUTING_DESTINATIONS[destId].companionPool;
  return pool.map((cid) => localizeCastName(cid, locale)).join(' · ');
}

export function localizeVisitorReaction(
  id: MungsilVisitorId,
  refreshmentId: RefreshmentId,
  locale: Locale,
): string {
  if (locale !== 'en') return getFriendVisitContent(id).refreshmentReactions[refreshmentId];
  return EN_VISITOR_REACTIONS[id][refreshmentId];
}

export function localizeRefreshmentName(id: RefreshmentId, locale: Locale): string {
  return locale === 'en' ? EN_REFRESHMENTS[id].name : REFRESHMENT_CATALOG[id].name;
}

export function localizeCareName(id: GentleCareId, locale: Locale): string {
  return locale === 'en' ? EN_CARE[id].name : GENTLE_CARE_CATALOG[id].name;
}

export function localizeCareDesc(id: GentleCareId, locale: Locale): string {
  return locale === 'en' ? EN_CARE[id].description : GENTLE_CARE_CATALOG[id].description;
}

export function localizeActionReaction(id: RaisingActionId, locale: Locale): string {
  if (locale !== 'en') return getRaisingActionSpec(id).mongmangLine;
  if (id in EN_REFRESHMENTS) return EN_REFRESHMENTS[id as RefreshmentId].reaction;
  return EN_CARE[id as GentleCareId].reaction;
}

export function localizePropName(id: BojagiPropId, locale: Locale): string {
  return locale === 'en' ? EN_PROPS[id] : BOJAGI_PROPS[id].name;
}

export function localizeDestinationMeta(
  id: OutingDestinationId,
  locale: Locale,
): { readonly name: string; readonly region: string } {
  if (locale === 'en') return EN_DESTINATIONS[id];
  const spec = OUTING_DESTINATIONS[id];
  return { name: spec.name, region: spec.region };
}

export function localizeOutingQuietMessage(phase: OutingPhase, koMessage: string, locale: Locale): string {
  return locale === 'en' ? EN_OUTING_QUIET[phase] : koMessage;
}

export function localizePostcard(
  spec: OutingPostcardSpec,
  locale: Locale,
): { readonly title: string; readonly lines: readonly [string, string] } {
  if (locale === 'en') return EN_POSTCARDS[spec.id];
  return { title: spec.title, lines: spec.lines };
}

export function localizeSouvenir(
  spec: OutingSouvenirSpec,
  locale: Locale,
): { readonly name: string; readonly loreLine: string } {
  if (locale === 'en') return EN_SOUVENIRS[spec.id];
  return { name: spec.name, loreLine: spec.loreLine };
}

export function localizeGrowthTitle(growth: ResolvedGrowthState, locale: Locale): string {
  if (locale !== 'en') return growth.roleTitle;
  if (growth.stage === 'stage_1_dew' || !growth.branch) return EN_GROWTH_STAGE1_TITLE;
  const meta = EN_BRANCH_META[growth.branch];
  return growth.stage === 'stage_3_master' ? meta.stage3Title : meta.stage2Title;
}

export function localizeBranchKnot(branchId: GrowthBranchId, locale: Locale): string {
  return locale === 'en' ? EN_BRANCH_META[branchId].knotLabel : GROWTH_BRANCHES[branchId].bojagiKnotLabel;
}

export function localizeBranchDecorations(
  branchId: GrowthBranchId,
  stage: GrowthStageId,
  locale: Locale,
): readonly string[] {
  if (locale !== 'en') {
    const spec = GROWTH_BRANCHES[branchId];
    return stage === 'stage_3_master' ? spec.stage3Decorations : spec.stage2Decorations;
  }
  const meta = EN_BRANCH_META[branchId];
  return stage === 'stage_3_master' ? meta.stage3Decorations : meta.stage2Decorations;
}
