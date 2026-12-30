// Phase 1 4분기 장식·역할 성장 도감 & 뭉실단 4친구 친밀도 한지 화면.
// - QA-3 불변식: 체형 변화 0%(bodyScaleDelta === 0), 오직 장식·역할·보자기 매듭만 분기한다.
// - 비-폼 한지 장부 형식: 네모 카드 스택 0건, 선형 진척 바 0건, 검은 풀폭 CTA 0건.
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocale, t, type Locale } from '../../i18n';
import {
  GROWTH_BRANCH_LIST,
  MUNGSIL_VISITORS,
  type FriendVisitLedger,
  type GrowthBranchId,
  type MungsilVisitorId,
  type OutingArchive,
  type ResolvedGrowthState,
} from '../../raising';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { HANJI_DEPTH_STYLES } from '../phase2/AmbientCraftLayers';
import { phase2Sensory } from '../phase2/phase2Sensory';
import { PHASE1_BRANCH_COLORS, PHASE1_PALETTE, getPhase1SceneSource } from './phase1Assets';
import {
  localizeBranchDecorations,
  localizeBranchKnot,
  localizeCastName,
  localizeGrowthTitle,
  localizeVisitorRole,
} from './phase1LocaleText';

export interface GrowthBranchesViewProps {
  readonly growth: ResolvedGrowthState;
  readonly friendVisits: FriendVisitLedger;
  readonly outingArchive: OutingArchive;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly locale?: Locale;
  readonly onSwitchSeasonalBranch: (branchId: GrowthBranchId) => void;
  readonly onGreetVisitor: (friendId: MungsilVisitorId) => void;
  readonly onBackToMaru: () => void;
}

const STAGE_KEY = {
  stage_1_dew: 'phase1.maru.stage1',
  stage_2_branch: 'phase1.maru.stage2',
  stage_3_master: 'phase1.maru.stage3',
} as const;

const BRANCH_SHORT_KEY: Readonly<
  Record<
    GrowthBranchId,
    | 'phase1.growth.branchShort.amber_teahouse'
    | 'phase1.growth.branchShort.celadon_wanderer'
    | 'phase1.growth.branchShort.plum_poet'
    | 'phase1.growth.branchShort.indigo_stargazer'
  >
> = {
  amber_teahouse: 'phase1.growth.branchShort.amber_teahouse',
  celadon_wanderer: 'phase1.growth.branchShort.celadon_wanderer',
  plum_poet: 'phase1.growth.branchShort.plum_poet',
  indigo_stargazer: 'phase1.growth.branchShort.indigo_stargazer',
};

const INTIMACY_DOTS = [0, 1, 2, 3, 4] as const;

export function GrowthBranchesView({
  growth,
  friendVisits,
  outingArchive,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  locale,
  onSwitchSeasonalBranch,
  onGreetVisitor,
  onBackToMaru,
}: GrowthBranchesViewProps) {
  const insets = useSafeAreaInsets();
  const activeLocale = locale ?? getLocale();
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const stageLabel = t(STAGE_KEY[growth.stage]);
  const displayDays = Math.max(1, growth.cumulativeDays);
  const roleTitle = localizeGrowthTitle(growth, activeLocale);

  return (
    <View style={styles.root} testID="phase1-growth-view">
      {/* 상단 고정 비-폼 한지 머리글 (top >= 58px) */}
      <View style={[styles.topHeaderWrap, { paddingTop: topOffset }]} testID="phase1-growth-top-hud">
        <View style={[styles.headerOuter, HANJI_DEPTH_STYLES.ribbonOuter]}>
          <View style={[styles.headerInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled });
                onBackToMaru();
              }}
              style={styles.backBtn}
              accessibilityRole="button"
              accessibilityLabel={t('phase1.common.backMaru')}
              testID="phase1-growth-back-btn"
            >
              <KText style={styles.backText}>{t('phase1.common.backMaru')}</KText>
            </Pressable>

            <View style={styles.headerTitleCol}>
              <KText style={styles.headerTitle} serif="title" numberOfLines={1}>
                {t('phase1.growth.title')}
              </KText>
              <KText style={styles.headerSub} numberOfLines={1}>
                {`${t('phase1.maru.dayMeta', { stage: stageLabel, days: displayDays })} · ${roleTitle}`}
              </KText>
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomOffset }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 뭉실단 5인 통일 수채·과슈 무경계 한지 프리즈 (팔레트 스와치 원 0건 · 0-박스) */}
        <View style={styles.friezeFrame} testID="phase1-growth-master-frieze">
          <Image
            source={getPhase1SceneSource('mungsil_frieze')}
            style={styles.friezeImg}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <KText style={styles.invariantLine} numberOfLines={1} testID="phase1-body-invariant-note">
            {quiet ? t('phase1.maru.quietLine') : t('phase1.growth.bodyInvariant')}
          </KText>
        </View>

        {/* 4갈래 장식·역할 성장 장부 (선형 바 · 카드 스택 0건) */}
        <View style={styles.sectionBlock} testID="phase1-growth-branches-list">
          <View style={styles.sectionHeadRow}>
            <KText style={styles.sectionHeading} serif="title">
              {t('phase1.growth.branchesHeading')}
            </KText>
            {growth.allowPenaltyFreeSeasonSwitch && (
              <KText style={styles.switchHint}>{t('phase1.growth.switchNote')}</KText>
            )}
          </View>

          {GROWTH_BRANCH_LIST.map((branch, idx) => {
            const isActive = growth.branch === branch.id;
            const pigmentHex = PHASE1_BRANCH_COLORS[branch.id];
            const knotLabel = localizeBranchKnot(branch.id, activeLocale);
            const decos = localizeBranchDecorations(branch.id, growth.stage, activeLocale);

            return (
              <View
                key={branch.id}
                style={[styles.ledgerRow, idx > 0 && styles.ledgerDivider]}
                testID={`phase1-branch-${branch.id}`}
              >
                <View style={[styles.pigmentSwatch, { backgroundColor: pigmentHex }]} />
                <View style={styles.branchBody}>
                  <View style={styles.branchTitleRow}>
                    <KText style={styles.branchName} serif="title" numberOfLines={1}>
                      {t(BRANCH_SHORT_KEY[branch.id])}
                    </KText>
                    <KText style={styles.branchKnot} numberOfLines={1}>
                      {t('phase1.growth.knotPrefix', { knot: knotLabel })}
                    </KText>
                  </View>
                  <KText style={styles.branchDecos} numberOfLines={1}>
                    {decos.join(' · ')}
                  </KText>
                </View>

                {isActive ? (
                  <View style={styles.currentSealTag} testID={`phase1-branch-active-${branch.id}`}>
                    <KText style={styles.currentSealText}>{t('phase1.growth.currentTag')}</KText>
                  </View>
                ) : growth.allowPenaltyFreeSeasonSwitch && !quiet ? (
                  <Pressable
                    onPress={() => {
                      phase2Sensory.triggerSensory('seal_stamp', { quiet, audioEnabled, hapticsEnabled });
                      onSwitchSeasonalBranch(branch.id);
                    }}
                    style={styles.switchBtn}
                    accessibilityRole="button"
                    accessibilityLabel={t('phase1.a11y.switchBranch', {
                      branch: t(BRANCH_SHORT_KEY[branch.id]),
                      action: t('phase1.growth.switchBtn'),
                    })}
                    testID={`phase1-branch-switch-${branch.id}`}
                  >
                    <KText style={styles.switchBtnText}>{t('phase1.growth.switchBtn')}</KText>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>

        {/* 뭉실단 4친구 친밀도 한지 띠 (선형 진척 바 0건 · quiet 시 인사 버튼 비노출) */}
        <View style={styles.sectionBlock} testID="phase1-friends-affinity-list">
          <KText style={styles.sectionHeading} serif="title">
            {t('phase1.growth.friendsHeading')}
          </KText>

          {MUNGSIL_VISITORS.map((friend, idx) => {
            const vid = friend.id as MungsilVisitorId;
            const friendName = localizeCastName(vid, activeLocale);
            const friendRole = localizeVisitorRole(vid, activeLocale);
            const intimacy = friendVisits.intimacyByFriend[vid] ?? 0;
            const meetCount = outingArchive.companionMeetCounts[vid] ?? 0;
            return (
              <View
                key={friend.id}
                style={[styles.friendRow, idx > 0 && styles.ledgerDivider]}
                testID={`phase1-friend-row-${friend.id}`}
              >
                <View style={styles.friendTextCol}>
                  <View style={styles.friendTopLine}>
                    <KText style={styles.friendName} serif="title">
                      {friendName}
                    </KText>
                    <KText style={styles.friendRole} numberOfLines={1}>
                      {friendRole}
                    </KText>
                  </View>
                  <View style={styles.friendMetaRow}>
                    <View
                      style={styles.intimacyDotRow}
                      accessible
                      accessibilityLabel={t('phase1.growth.intimacyA11y', {
                        name: friendName,
                        count: intimacy,
                      })}
                    >
                      {INTIMACY_DOTS.map((d) => (
                        <View
                          key={d}
                          style={[
                            styles.intimacyDot,
                            d < Math.min(5, intimacy)
                              ? styles.intimacyDotFilled
                              : styles.intimacyDotEmpty,
                          ]}
                        />
                      ))}
                    </View>
                    <KText style={styles.meetCountText}>
                      {t('phase1.growth.meetCount', { count: meetCount })}
                    </KText>
                  </View>
                </View>

                {!quiet && (
                  <Pressable
                    onPress={() => {
                      phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled });
                      onGreetVisitor(vid);
                    }}
                    style={styles.greetBtn}
                    accessibilityRole="button"
                    accessibilityLabel={t('phase1.a11y.sayHello', {
                      name: friendName,
                      action: t('phase1.growth.helloBtn'),
                    })}
                    testID={`phase1-friend-greet-${friend.id}`}
                  >
                    <KText style={styles.greetBtnText}>{t('phase1.growth.helloBtn')}</KText>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PHASE1_PALETTE.hanji,
  },
  topHeaderWrap: {
    paddingHorizontal: 14,
    paddingBottom: 4,
    backgroundColor: PHASE1_PALETTE.hanji,
  },
  headerOuter: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
    paddingVertical: 2,
  },
  headerInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE1_PALETTE.inkRuleSoft,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingRight: 8,
    gap: 8,
  },
  backBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: PHASE1_PALETTE.inkRule,
  },
  backText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE1_PALETTE.ink,
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headerTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(15),
  },
  headerSub: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 4,
    gap: 8,
  },
  friezeFrame: {
    backgroundColor: PHASE1_PALETTE.hanji,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
    paddingTop: 4,
    paddingBottom: 6,
    alignItems: 'center',
    gap: 4,
  },
  friezeImg: {
    width: '100%',
    height: 104,
  },
  invariantLine: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE1_PALETTE.celadon,
  },
  sectionBlock: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
    paddingVertical: 5,
  },
  sectionHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 2,
    gap: 8,
  },
  sectionHeading: {
    fontFamily: SERIF,
    fontSize: 13,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(13),
    marginBottom: 2,
  },
  switchHint: {
    fontFamily: SANS,
    fontSize: 11,
    color: PHASE1_PALETTE.inkSub,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    gap: 9,
  },
  ledgerDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PHASE1_PALETTE.inkRuleSoft,
  },
  pigmentSwatch: {
    width: 8,
    height: 20,
    borderRadius: 2,
  },
  branchBody: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  branchTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  branchName: {
    fontFamily: SERIF,
    fontSize: 13,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(13),
  },
  branchKnot: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  branchDecos: {
    fontFamily: SANS,
    fontSize: 11,
    color: PHASE1_PALETTE.inkSub,
  },
  currentSealTag: {
    minWidth: 44,
    minHeight: 28,
    paddingHorizontal: 8,
    borderRadius: 3,
    backgroundColor: PHASE1_PALETTE.seal,
    justifyContent: 'center',
    alignItems: 'center',
  },
  currentSealText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: PHASE1_PALETTE.sealText,
  },
  switchBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
  },
  switchBtnText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE1_PALETTE.ink,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 1,
    gap: 8,
  },
  friendTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  friendTopLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  friendName: {
    fontFamily: SERIF,
    fontSize: 13,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(13),
  },
  friendRole: {
    fontFamily: SANS,
    fontSize: 11,
    color: PHASE1_PALETTE.inkSub,
    flexShrink: 1,
  },
  friendMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  intimacyDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  intimacyDot: {
    width: 7,
    height: 7,
    borderRadius: 1,
    borderWidth: 1.2,
    transform: [{ rotate: '45deg' }],
  },
  intimacyDotFilled: {
    backgroundColor: PHASE1_PALETTE.seal,
    borderColor: PHASE1_PALETTE.seal,
  },
  intimacyDotEmpty: {
    backgroundColor: 'transparent',
    borderColor: PHASE1_PALETTE.inkRule,
  },
  meetCountText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE1_PALETTE.celadon,
  },
  greetBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: PHASE1_PALETTE.inkRule,
  },
  greetBtnText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE1_PALETTE.ink,
  },
});
