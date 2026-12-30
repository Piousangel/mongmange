// Phase 1 보자기 3시간 한국 명소 외출 준비 · 외출 중 · 19.5:9 통일 수채 엽서 귀환 뷰.
// - 외출 준비: maru-bojagi-outing.jpg(19.5:9) 무볼터치 뽀귄 + 홍매화, 비-폼 행선지 띠(주홍 점 표식) + 주홍 출발 낙관.
// - [H-2] 외출 중(traveling) 조기 엽서 스포일러 차단 + 현재 선택 명소의 실제 방문 여부(visitedDestinations)만 판정.
// - 귀환 엽서(OutingReturnPostcardView): Gate 0 통일 수채 엽서 3종 + 동행 친구 + 기념품 + 2줄 시구 + 주홍 간직 낙관.
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocale, t, type Locale } from '../../i18n';
import {
  BOJAGI_PROP_IDS,
  OUTING_DESTINATIONS,
  OUTING_DESTINATION_IDS,
  REFRESHMENT_IDS,
  type BojagiPropId,
  type MungsilVisitorId,
  type OutingArchive,
  type OutingDestinationId,
  type OutingPostcardSpec,
  type OutingReturnReceipt,
  type OutingSouvenirSpec,
  type OutingStatusView,
  type RefreshmentId,
} from '../../raising';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { HANJI_DEPTH_STYLES, VermilionSealButton } from '../phase2/AmbientCraftLayers';
import { phase2Sensory } from '../phase2/phase2Sensory';
import { PHASE1_PALETTE, getOutingPostcardImage, getPhase1SceneSource } from './phase1Assets';
import {
  localizeCastName,
  localizeDestinationMeta,
  localizeOutingQuietMessage,
  localizePostcard,
  localizePropName,
  localizeRefreshmentName,
  localizeSouvenir,
} from './phase1LocaleText';

/** [H-2] 외출 상태별 우측 주홍 낙관 동작 순수 판정(traveling 중 엽서 스포일러 0% 차단) */
export function resolveOutingSealAction(input: {
  readonly isReady: boolean;
  readonly isTraveling: boolean;
}): 'claim' | 'back_maru' | 'depart' {
  if (input.isReady) return 'claim';
  if (input.isTraveling) return 'back_maru';
  return 'depart';
}

/** [H-2] 선택한 명소의 귀환 엽서 보기 버튼 노출 여부(미방문 명소·외출 중·고요 모드 스포일러 차단) */
export function canViewSelectedDestinationPostcard(input: {
  readonly outingArchive: OutingArchive;
  readonly selectedDest: OutingDestinationId;
  readonly isReady: boolean;
  readonly isTraveling: boolean;
  readonly quiet?: boolean;
}): boolean {
  if (input.quiet) return false;
  if (input.isReady) return true;
  if (input.isTraveling) return false;
  return input.outingArchive.visitedDestinations.includes(input.selectedDest);
}

const DEST_LABEL_KEYS: Readonly<
  Record<
    OutingDestinationId,
    'phase1.outing.dest.gyeongju' | 'phase1.outing.dest.andong' | 'phase1.outing.dest.jeju'
  >
> = {
  gyeongju: 'phase1.outing.dest.gyeongju',
  andong: 'phase1.outing.dest.andong',
  jeju: 'phase1.outing.dest.jeju',
};

const DEFAULT_PAIR_BY_DEST: Readonly<
  Record<OutingDestinationId, { readonly snack: RefreshmentId; readonly prop: BojagiPropId }>
> = {
  gyeongju: { snack: 'gotgam', prop: 'hanji_lantern' },
  andong: { snack: 'yakgwa', prop: 'river_compass' },
  jeju: { snack: 'yuja_tea', prop: 'camellia_ribbon' },
};

export interface BojagiOutingViewProps {
  readonly outingStatus: OutingStatusView;
  readonly outingArchive: OutingArchive;
  readonly initialDestination?: OutingDestinationId;
  readonly quiet?: boolean;
  readonly locale?: Locale;
  readonly onDepartOuting: (
    snackId: RefreshmentId,
    propId: BojagiPropId,
    destinationId: OutingDestinationId,
  ) => void;
  readonly onClaimOuting: () => void;
  readonly onOpenPostcard: (destinationId: OutingDestinationId) => void;
  readonly onBackToMaru: () => void;
}

export function BojagiOutingView({
  outingStatus,
  outingArchive,
  initialDestination = 'gyeongju',
  quiet = false,
  locale,
  onDepartOuting,
  onClaimOuting,
  onOpenPostcard,
  onBackToMaru,
}: BojagiOutingViewProps) {
  const insets = useSafeAreaInsets();
  const activeLocale = locale ?? getLocale();
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const activeTripDest =
    outingStatus.phase === 'traveling' || outingStatus.phase === 'ready_to_claim'
      ? outingStatus.destinationId
      : null;
  const [selectedDest, setSelectedDest] = useState<OutingDestinationId>(
    activeTripDest ?? initialDestination,
  );
  const [snackId, setSnackId] = useState<RefreshmentId>(DEFAULT_PAIR_BY_DEST[selectedDest].snack);
  const [propId, setPropId] = useState<BojagiPropId>(DEFAULT_PAIR_BY_DEST[selectedDest].prop);

  const handleSelectDest = (dest: OutingDestinationId) => {
    phase2Sensory.triggerSensory('stone_select', { quiet });
    setSelectedDest(dest);
    setSnackId(DEFAULT_PAIR_BY_DEST[dest].snack);
    setPropId(DEFAULT_PAIR_BY_DEST[dest].prop);
  };

  const handleCycleSnack = () => {
    phase2Sensory.triggerSensory('gentle_touch', { quiet });
    const idx = REFRESHMENT_IDS.indexOf(snackId);
    setSnackId(REFRESHMENT_IDS[(idx + 1) % REFRESHMENT_IDS.length]!);
  };

  const handleCycleProp = () => {
    phase2Sensory.triggerSensory('gentle_touch', { quiet });
    const idx = BOJAGI_PROP_IDS.indexOf(propId);
    setPropId(BOJAGI_PROP_IDS[(idx + 1) % BOJAGI_PROP_IDS.length]!);
  };

  const isTraveling = outingStatus.phase === 'traveling';
  const isReady = outingStatus.phase === 'ready_to_claim';
  const showPostcardLink = canViewSelectedDestinationPostcard({
    outingArchive,
    selectedDest,
    isReady,
    isTraveling,
    quiet,
  });

  const remHours = Math.floor(outingStatus.remainingMs / 3_600_000);
  const remMins = Math.max(0, Math.floor((outingStatus.remainingMs % 3_600_000) / 60_000));

  const headerTitle = quiet
    ? t('phase1.outing.headerQuiet')
    : isReady
      ? t('phase1.outing.headerReady')
      : isTraveling && outingStatus.destinationId
        ? t('phase1.outing.headerTravel', { dest: t(DEST_LABEL_KEYS[outingStatus.destinationId]) })
        : t('phase1.outing.headerTitle');

  const headerRight = isTraveling
    ? t('phase1.outing.remaining', { hours: remHours, mins: remMins })
    : t('phase1.outing.durationLabel');

  const sealAction = resolveOutingSealAction({ isReady, isTraveling });
  const sealLabel =
    sealAction === 'claim'
      ? t('phase1.outing.sealClaim')
      : sealAction === 'back_maru'
        ? t('phase1.common.backMaru')
        : t('phase1.outing.sealDepart');

  const handlePressSeal = () => {
    if (sealAction === 'claim') {
      onClaimOuting();
      return;
    }
    if (sealAction === 'back_maru') {
      onBackToMaru();
      return;
    }
    onDepartOuting(snackId, propId, selectedDest);
  };

  const localizedQuietMsg = localizeOutingQuietMessage(
    outingStatus.phase,
    outingStatus.quietMessage,
    activeLocale,
  );
  const dialogueText = quiet
    ? t('phase1.maru.quietLine')
    : isTraveling || isReady
      ? localizedQuietMsg
      : t('phase1.outing.ppogwinGuide');

  const snackName = localizeRefreshmentName(snackId, activeLocale);
  const propName = localizePropName(propId, activeLocale);

  return (
    <View style={styles.root} testID="phase1-bojagi-outing-view">
      <Image
        source={getPhase1SceneSource('maru_bojagi')}
        style={styles.sceneBg}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* 상단 비-폼 한지 리본 (top >= 58px) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase1-outing-top-hud">
        <View style={[styles.ribbonOuter, HANJI_DEPTH_STYLES.ribbonOuter]}>
          <View style={[styles.topRibbonInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', { quiet });
                onBackToMaru();
              }}
              style={styles.backBtn}
              accessibilityRole="button"
              accessibilityLabel={t('phase1.common.backMaru')}
              testID="phase1-outing-back-btn"
            >
              <KText style={styles.backBtnText}>{t('phase1.common.backMaru')}</KText>
            </Pressable>

            <View style={styles.headerCenter}>
              <KText style={styles.headerTitle} serif="title" numberOfLines={1}>
                {headerTitle}
              </KText>
              <KText style={styles.headerSub} numberOfLines={1}>
                {headerRight}
              </KText>
            </View>
          </View>
        </View>
      </View>

      {/* 하단 비-폼 행선지 선택 띠 + 보자기 꾸림 요약 + 대사 띠 + 주홍 출발 낙관 (bottom >= 38px) */}
      <View style={[styles.bottomArea, { bottom: bottomOffset }]} testID="phase1-outing-bottom">
        {/* 행선지 선택 띠 (단색 원 라디오 0건 · 주홍 점 표식) */}
        <View style={[styles.ribbonOuter, HANJI_DEPTH_STYLES.dockOuter]}>
          <View style={[styles.destRow, HANJI_DEPTH_STYLES.innerHighlight]} testID="phase1-outing-dest-strip">
            {OUTING_DESTINATION_IDS.map((destId, idx) => {
              const active = selectedDest === destId;
              return (
                <View key={destId} style={styles.destSlotWrap}>
                  {idx > 0 && <View style={styles.destVertRule} />}
                  <Pressable
                    onPress={() => handleSelectDest(destId)}
                    style={styles.destBtn}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={t(DEST_LABEL_KEYS[destId])}
                    testID={`phase1-dest-${destId}`}
                  >
                    <View style={styles.destLabelRow}>
                      {active && <View style={styles.vermilionDot} />}
                      <KText style={[styles.destText, active && styles.destTextActive]} numberOfLines={1}>
                        {t(DEST_LABEL_KEYS[destId])}
                      </KText>
                    </View>
                    <View style={[styles.destActiveRule, active && styles.destActiveRuleOn]} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>

        {/* 보자기 다과·소품 1줄 요약 (탭으로 순환 가능, >= 44px 터치 타깃) */}
        <View style={styles.packRow}>
          <Pressable
            onPress={handleCycleSnack}
            style={styles.packItem}
            accessibilityRole="button"
            accessibilityLabel={t('phase1.a11y.packItem', {
              label: t('phase1.outing.snackLabel'),
              name: snackName,
            })}
            testID="phase1-pack-snack-btn"
          >
            <KText style={styles.packKey}>{t('phase1.outing.snackLabel')}</KText>
            <KText style={styles.packVal} numberOfLines={1}>
              {snackName}
            </KText>
          </Pressable>
          <View style={styles.packDivider} />
          <Pressable
            onPress={handleCycleProp}
            style={styles.packItem}
            accessibilityRole="button"
            accessibilityLabel={t('phase1.a11y.packItem', {
              label: t('phase1.outing.propLabel'),
              name: propName,
            })}
            testID="phase1-pack-prop-btn"
          >
            <KText style={styles.packKey}>{t('phase1.outing.propLabel')}</KText>
            <KText style={styles.packVal} numberOfLines={1}>
              {propName}
            </KText>
          </Pressable>
        </View>

        {/* 대사 띠 + 우측 48x48 주홍 출발/수령 낙관 */}
        <View style={styles.actionRow}>
          <View style={[styles.dialogueBox, HANJI_DEPTH_STYLES.speechElevation]}>
            <View style={styles.dialogueAccent} />
            <View style={styles.dialogueCol}>
              <KText style={styles.dialogueText} numberOfLines={1} testID="phase1-outing-dialogue">
                {dialogueText}
              </KText>
              {showPostcardLink && (
                <Pressable
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', { quiet });
                    if (isReady) onClaimOuting();
                    else onOpenPostcard(selectedDest);
                  }}
                  style={styles.postcardLinkBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t('phase1.outing.viewPostcard')}
                  testID="phase1-outing-view-postcard-btn"
                >
                  <KText style={styles.postcardLinkText}>{t('phase1.outing.viewPostcard')}</KText>
                </Pressable>
              )}
            </View>
          </View>

          <VermilionSealButton
            label={sealLabel}
            accessibilityLabel={sealLabel}
            onPress={handlePressSeal}
            size={48}
            fontSize={13}
            quiet={quiet}
            testID="phase1-outing-depart-seal"
          />
        </View>
      </View>
    </View>
  );
}

export interface OutingReturnPostcardViewProps {
  readonly receipt: OutingReturnReceipt | null;
  readonly fallbackDestinationId?: OutingDestinationId;
  readonly quiet?: boolean;
  readonly locale?: Locale;
  readonly onSharePostcard?: () => void;
  readonly onKeepPostcard: () => void;
}

/** 19.5:9 수채 엽서 귀환 뷰 (경주/안동/제주 + 동행 친구 + 기념품 + 2줄 시구 + 주홍 간직 낙관) */
export function OutingReturnPostcardView({
  receipt,
  fallbackDestinationId = 'gyeongju',
  quiet = false,
  locale,
  onSharePostcard,
  onKeepPostcard,
}: OutingReturnPostcardViewProps) {
  const insets = useSafeAreaInsets();
  const activeLocale = locale ?? getLocale();
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const destId: OutingDestinationId = receipt?.destinationId ?? fallbackDestinationId;
  const destSpec = OUTING_DESTINATIONS[destId];
  const destMeta = localizeDestinationMeta(destId, activeLocale);
  const companionId: MungsilVisitorId = receipt?.companionId ?? destSpec.companionPool[0];
  const companionName = localizeCastName(companionId, activeLocale);
  const postcardSpec: OutingPostcardSpec = receipt?.postcard ?? destSpec.postcards[0];
  const souvenirSpec: OutingSouvenirSpec = receipt?.souvenir ?? destSpec.souvenir;
  const postcard = localizePostcard(postcardSpec, activeLocale);
  const souvenir = localizeSouvenir(souvenirSpec, activeLocale);

  return (
    <View style={styles.root} testID="phase1-outing-postcard-view">
      <Image
        source={getOutingPostcardImage(destId)}
        style={styles.sceneBg}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* 상단 엽서 한지 리본 (top >= 58px) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase1-postcard-top-hud">
        <View style={[styles.ribbonOuter, HANJI_DEPTH_STYLES.ribbonOuter]}>
          <View style={[styles.postcardTopInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <KText style={styles.postcardRegionText} numberOfLines={1}>
              {`${destMeta.region} · ${destMeta.name}`}
            </KText>
            <KText style={styles.postcardCompanionText} serif="title" numberOfLines={1} testID="phase1-postcard-companion">
              {t('phase1.postcard.companionLine', {
                friend: companionName,
                dest: t(DEST_LABEL_KEYS[destId]),
              })}
            </KText>
          </View>
        </View>
      </View>

      {/* 하단 2줄 시구 + 기념품 + 주홍 간직 낙관 (bottom >= 38px) */}
      <View style={[styles.bottomArea, { bottom: bottomOffset }]} testID="phase1-postcard-bottom">
        <View style={[styles.ribbonOuter, HANJI_DEPTH_STYLES.dockOuter]}>
          <View style={[styles.postcardPanelInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <KText style={styles.postcardTitle} serif="title" numberOfLines={1} testID="phase1-postcard-title">
              {postcard.title}
            </KText>

            <View style={styles.poemBlock}>
              <KText style={styles.poemLine}>{postcard.lines[0]}</KText>
              <KText style={styles.poemLine}>{postcard.lines[1]}</KText>
            </View>

            <View style={styles.postcardRule} />

            <View style={styles.souvenirRow}>
              <View style={styles.souvenirTextCol}>
                <KText style={styles.souvenirName} numberOfLines={1} testID="phase1-postcard-souvenir">
                  {t('phase1.postcard.souvenirPrefix', { name: souvenir.name })}
                </KText>
                <KText style={styles.souvenirLore} numberOfLines={1}>
                  {souvenir.loreLine}
                </KText>
                {!quiet && onSharePostcard && (
                  <Pressable
                    onPress={() => {
                      phase2Sensory.triggerSensory('gentle_touch', { quiet });
                      onSharePostcard();
                    }}
                    style={styles.postcardLinkBtn}
                    accessibilityRole="button"
                    accessibilityLabel={t('phase3.postcard.shareA11y')}
                    testID="phase3-postcard-share-btn"
                  >
                    <KText style={styles.postcardLinkText}>{t('phase3.postcard.share')}</KText>
                  </Pressable>
                )}
              </View>

              <VermilionSealButton
                label={t('phase1.postcard.sealKeep')}
                accessibilityLabel={t('phase1.postcard.keepA11y')}
                onPress={onKeepPostcard}
                size={48}
                fontSize={13}
                quiet={quiet}
                testID="phase1-postcard-keep-seal"
              />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PHASE1_PALETTE.hanji,
    position: 'relative',
    overflow: 'hidden',
  },
  sceneBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  topRibbonWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 5,
  },
  ribbonOuter: {
    backgroundColor: PHASE1_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
    paddingVertical: 2,
  },
  topRibbonInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE1_PALETTE.inkRuleSoft,
    paddingHorizontal: 8,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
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
  backBtnText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE1_PALETTE.ink,
  },
  headerCenter: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headerTitle: {
    fontFamily: SERIF,
    fontSize: 14,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(14),
  },
  headerSub: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  bottomArea: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 6,
    gap: 7,
  },
  destRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE1_PALETTE.inkRuleSoft,
    flexDirection: 'row',
    alignItems: 'center',
  },
  destSlotWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  destVertRule: {
    width: 1,
    height: 18,
    backgroundColor: PHASE1_PALETTE.inkRule,
  },
  destBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 4,
  },
  destActiveRule: {
    width: 28,
    height: 1.5,
    backgroundColor: 'transparent',
  },
  destActiveRuleOn: {
    backgroundColor: PHASE1_PALETTE.seal,
  },
  destLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  vermilionDot: {
    width: 6,
    height: 6,
    borderRadius: 1,
    backgroundColor: PHASE1_PALETTE.seal,
    transform: [{ rotate: '45deg' }],
  },
  destText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  destTextActive: {
    fontWeight: '700',
    color: PHASE1_PALETTE.ink,
  },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PHASE1_PALETTE.hanjiRibbon,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE1_PALETTE.inkRule,
  },
  packItem: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  packDivider: {
    width: 1,
    height: 16,
    backgroundColor: PHASE1_PALETTE.inkRule,
  },
  packKey: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: PHASE1_PALETTE.celadon,
  },
  packVal: {
    fontFamily: SERIF,
    fontSize: 12,
    color: PHASE1_PALETTE.ink,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dialogueBox: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PHASE1_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
    paddingRight: 10,
    gap: 9,
  },
  dialogueAccent: {
    width: 3,
    alignSelf: 'stretch',
    backgroundColor: PHASE1_PALETTE.indigo,
  },
  dialogueCol: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 6,
    gap: 2,
  },
  dialogueText: {
    fontFamily: SERIF,
    fontSize: 13,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(13),
  },
  postcardLinkBtn: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  postcardLinkText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE1_PALETTE.seal,
  },
  postcardTopInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE1_PALETTE.inkRuleSoft,
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 3,
  },
  postcardRegionText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: PHASE1_PALETTE.celadon,
  },
  postcardCompanionText: {
    fontFamily: SERIF,
    fontSize: 16,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(16),
  },
  postcardPanelInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE1_PALETTE.inkRuleSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  postcardTitle: {
    fontFamily: SERIF,
    fontSize: 17,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(17),
  },
  poemBlock: {
    gap: 3,
  },
  poemLine: {
    fontFamily: SERIF,
    fontSize: 14,
    lineHeight: 21,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(14),
  },
  postcardRule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: PHASE1_PALETTE.inkRule,
  },
  souvenirRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  souvenirTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  souvenirName: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE1_PALETTE.celadon,
  },
  souvenirLore: {
    fontFamily: SANS,
    fontSize: 12,
    color: PHASE1_PALETTE.inkSub,
  },
});
