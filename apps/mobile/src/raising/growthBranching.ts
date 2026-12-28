// Phase 1 4분기 장식·역할 성장 상태머신.
// - QA-3 R8 불변식: 몸 크기·체중·체형 변화 0% (`bodyScaleDelta: 0` 리터럴 고정).
// - 1단계(누적 1~6일) -> 2단계(누적 7~20일, 4갈래 장식·역할 분기) -> 3단계(누적 21일+, 완성 칭호 + 무페널티 계절 전환).
import rawContent from './raisingContent.data.json';
import { TEMPERAMENT_IDS, type TemperamentAffinity, type TemperamentId } from './refreshments';

export const GROWTH_STAGE_IDS = ['stage_1_dew', 'stage_2_branch', 'stage_3_master'] as const;
export type GrowthStageId = (typeof GROWTH_STAGE_IDS)[number];

export const GROWTH_BRANCH_IDS = [
  'amber_teahouse',
  'celadon_wanderer',
  'plum_poet',
  'indigo_stargazer',
] as const;
export type GrowthBranchId = (typeof GROWTH_BRANCH_IDS)[number];

export const STAGE_2_MIN_DAYS = 7;
export const STAGE_3_MIN_DAYS = 21;

const STAGE_ORDER: Readonly<Record<GrowthStageId, number>> = {
  stage_1_dew: 1,
  stage_2_branch: 2,
  stage_3_master: 3,
};

const TEMPERAMENT_TO_BRANCH: Readonly<Record<TemperamentId, GrowthBranchId>> = {
  amber: 'amber_teahouse',
  celadon: 'celadon_wanderer',
  plum: 'plum_poet',
  indigo: 'indigo_stargazer',
};

const BRANCH_TO_TEMPERAMENT: Readonly<Record<GrowthBranchId, TemperamentId>> = {
  amber_teahouse: 'amber',
  celadon_wanderer: 'celadon',
  plum_poet: 'plum',
  indigo_stargazer: 'indigo',
};

export interface GrowthBranchSpec {
  readonly id: GrowthBranchId;
  readonly temperament: TemperamentId;
  readonly stage2Title: string;
  readonly stage3Title: string;
  readonly stage2Description: string;
  readonly stage3Description: string;
  readonly bojagiKnotLabel: string;
  readonly stage2Decorations: readonly string[];
  readonly stage3Decorations: readonly string[];
  /** 체형 변화 0% 불변 계약 — 오직 장식·역할·보자기 매듭만 분기한다 */
  readonly bodyScaleDelta: 0;
}

export interface ResolvedGrowthState {
  readonly stage: GrowthStageId;
  readonly cumulativeDays: number;
  readonly branch: GrowthBranchId | null;
  readonly activeTemperament: TemperamentId;
  readonly roleTitle: string;
  readonly description: string;
  readonly bojagiKnotLabel: string;
  readonly decorations: readonly string[];
  /** 체형 변화 0% 불변 계약 */
  readonly bodyScaleDelta: 0;
  readonly allowPenaltyFreeSeasonSwitch: boolean;
}

interface BranchCopyEntry {
  readonly stage2Title: string;
  readonly stage3Title: string;
  readonly stage2Description: string;
  readonly stage3Description: string;
  readonly bojagiKnotLabel: string;
  readonly stage2Decorations: readonly string[];
  readonly stage3Decorations: readonly string[];
}

const STAGE1_COPY = rawContent.growth.stage1 as {
  readonly title: string;
  readonly description: string;
  readonly bojagiKnotLabel: string;
  readonly decorations: readonly string[];
};
const BRANCH_COPY = rawContent.growth.branches as Readonly<Record<GrowthBranchId, BranchCopyEntry>>;

export const GROWTH_BRANCHES: Readonly<Record<GrowthBranchId, GrowthBranchSpec>> = {
  amber_teahouse: {
    id: 'amber_teahouse',
    temperament: 'amber',
    ...BRANCH_COPY.amber_teahouse,
    bodyScaleDelta: 0,
  },
  celadon_wanderer: {
    id: 'celadon_wanderer',
    temperament: 'celadon',
    ...BRANCH_COPY.celadon_wanderer,
    bodyScaleDelta: 0,
  },
  plum_poet: {
    id: 'plum_poet',
    temperament: 'plum',
    ...BRANCH_COPY.plum_poet,
    bodyScaleDelta: 0,
  },
  indigo_stargazer: {
    id: 'indigo_stargazer',
    temperament: 'indigo',
    ...BRANCH_COPY.indigo_stargazer,
    bodyScaleDelta: 0,
  },
};

export const GROWTH_BRANCH_LIST: readonly GrowthBranchSpec[] = GROWTH_BRANCH_IDS.map((id) => GROWTH_BRANCHES[id]);

export function isGrowthBranchId(id: string): id is GrowthBranchId {
  return (GROWTH_BRANCH_IDS as readonly string[]).includes(id);
}

export function isGrowthStageId(id: string): id is GrowthStageId {
  return (GROWTH_STAGE_IDS as readonly string[]).includes(id);
}

export function temperamentOfBranch(branchId: GrowthBranchId): TemperamentId {
  return BRANCH_TO_TEMPERAMENT[branchId];
}

export function branchOfTemperament(temperament: TemperamentId): GrowthBranchId {
  return TEMPERAMENT_TO_BRANCH[temperament];
}

export function resolveGrowthStage(cumulativeDays: number): GrowthStageId {
  const safeDays = Number.isFinite(cumulativeDays) && cumulativeDays > 0 ? Math.floor(cumulativeDays) : 0;
  if (safeDays >= STAGE_3_MIN_DAYS) return 'stage_3_master';
  if (safeDays >= STAGE_2_MIN_DAYS) return 'stage_2_branch';
  return 'stage_1_dew';
}

export function resolveDominantTemperament(affinity: TemperamentAffinity): TemperamentId {
  let best: TemperamentId = TEMPERAMENT_IDS[0];
  let bestScore = -Infinity;
  for (const id of TEMPERAMENT_IDS) {
    const raw = affinity[id];
    const score = typeof raw === 'number' && Number.isFinite(raw) ? raw : -Infinity;
    if (score > bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

export function resolveDominantBranch(affinity: TemperamentAffinity): GrowthBranchId {
  return TEMPERAMENT_TO_BRANCH[resolveDominantTemperament(affinity)];
}

export function canSwitchSeasonalBranch(stage: GrowthStageId): boolean {
  return stage === 'stage_3_master';
}

/**
 * 누적 일차와 4분기 기질 친화도에서 현재 성장 단계·장식·칭호를 결정적으로 산출한다.
 * - `previousStage`가 전달되면 성장 단계는 절대 역행하지 않는다(방치 패널티 0%).
 * - 3단계(`stage_3_master`)에서는 `seasonalBranchOverride`로 무페널티 계절 전환이 가능하다.
 */
export function evaluateGrowthState(input: {
  readonly cumulativeDays: number;
  readonly affinity: TemperamentAffinity;
  readonly previousStage?: GrowthStageId;
  readonly lockedBranch?: GrowthBranchId | null;
  readonly seasonalBranchOverride?: GrowthBranchId | null;
}): ResolvedGrowthState {
  const safeDays = Number.isFinite(input.cumulativeDays) && input.cumulativeDays > 0 ? Math.floor(input.cumulativeDays) : 0;
  const computedStage = resolveGrowthStage(safeDays);
  const stage: GrowthStageId =
    input.previousStage && STAGE_ORDER[input.previousStage] > STAGE_ORDER[computedStage]
      ? input.previousStage
      : computedStage;

  const dominantTemperament = resolveDominantTemperament(input.affinity);

  if (stage === 'stage_1_dew') {
    return {
      stage,
      cumulativeDays: safeDays,
      branch: null,
      activeTemperament: dominantTemperament,
      roleTitle: STAGE1_COPY.title,
      description: STAGE1_COPY.description,
      bojagiKnotLabel: STAGE1_COPY.bojagiKnotLabel,
      decorations: STAGE1_COPY.decorations,
      bodyScaleDelta: 0,
      allowPenaltyFreeSeasonSwitch: false,
    };
  }

  const baseBranch = input.lockedBranch ?? TEMPERAMENT_TO_BRANCH[dominantTemperament];
  const activeBranch =
    stage === 'stage_3_master' && input.seasonalBranchOverride ? input.seasonalBranchOverride : baseBranch;
  const spec = GROWTH_BRANCHES[activeBranch];

  if (stage === 'stage_2_branch') {
    return {
      stage,
      cumulativeDays: safeDays,
      branch: activeBranch,
      activeTemperament: spec.temperament,
      roleTitle: spec.stage2Title,
      description: spec.stage2Description,
      bojagiKnotLabel: spec.bojagiKnotLabel,
      decorations: spec.stage2Decorations,
      bodyScaleDelta: 0,
      allowPenaltyFreeSeasonSwitch: false,
    };
  }

  return {
    stage: 'stage_3_master',
    cumulativeDays: safeDays,
    branch: activeBranch,
    activeTemperament: spec.temperament,
    roleTitle: spec.stage3Title,
    description: spec.stage3Description,
    bojagiKnotLabel: spec.bojagiKnotLabel,
    decorations: spec.stage3Decorations,
    bodyScaleDelta: 0,
    allowPenaltyFreeSeasonSwitch: true,
  };
}
