// Phase 1 비-폼 다과 나누기 & 돌보기 반투명 한지 시트.
// - maru-friends-visit.jpg 위 몽망이와 친구들 얼굴을 가리지 않도록 하단 마루 영역에만 간결히 펼쳐진다.
// - 네모 카드 스택 · 선형 진척 바 · 검은 풀폭 CTA 0건, 모든 버튼 >= 44px 터치 타깃.
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_DURATIONS,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsMotionSpec,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, t, type Locale } from '../../i18n';
import {
  GENTLE_CARE_LIST,
  REFRESHMENT_LIST,
  computeBojagiFoldPhysics,
  resolveLivingSpringPreset,
  type DayVisitSchedule,
  type GentleCareId,
  type RefreshmentId,
} from '../../raising';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { getHanjiDepthStyles } from '../phase2/AmbientCraftLayers';
import { phase2Sensory } from '../phase2/phase2Sensory';
import {
  localizeCareDesc,
  localizeCareName,
  localizeCastName,
  localizeRefreshmentName,
  localizeVisitorGreeting,
  localizeVisitorReaction,
} from './phase1LocaleText';

export interface RefreshmentCareSheetProps {
  readonly teaAroma: number;
  readonly heartWarmth: number;
  readonly recentRefreshmentId: RefreshmentId | null;
  readonly dayVisits: DayVisitSchedule;
  readonly reactionLine: string | null;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly locale?: Locale;
  readonly onServeRefreshment: (id: RefreshmentId) => void;
  readonly onGentleCare: (id: GentleCareId) => void;
  readonly onClose: () => void;
}

export function RefreshmentCareSheet({
  recentRefreshmentId,
  dayVisits,
  reactionLine,
  quiet = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  locale,
  onServeRefreshment,
  onGentleCare,
  onClose,
}: RefreshmentCareSheetProps) {
  const insets = useSafeAreaInsets();
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = REFRESHMENT_STYLES_BY_THEME[midsTheme.mode];
  const depthStyles = getHanjiDepthStyles(midsTheme.mode);
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;
  const motionSpec = resolveMidsMotionSpec('petSquash', { reduceMotion, quietMode: quiet });
  const effectiveHaptics = hapticsEnabled && motionSpec.hapticsAllowed;
  const bottomOffset = Math.max(insets.bottom + 14, 38);
  const [servePulseKey, setServePulseKey] = useState(0);
  const [bounceBox] = useState<{ readonly val: Animated.Value | null }>(() => ({
    val: typeof Animated?.Value === 'function' ? new Animated.Value(0) : null,
  }));

  useEffect(() => {
    const bv = bounceBox.val;
    if (quiet || servePulseKey <= 0 || !bv || typeof Animated?.sequence !== 'function') {
      bv?.setValue(0);
      return () => undefined;
    }
    bv.setValue(0);
    const preset = resolveLivingSpringPreset('bojagiFold', reduceMotion);
    if (reduceMotion || preset.isReducedMotionFallback) {
      const fade = Animated.sequence([
        Animated.timing(bv, {
          toValue: 1,
          duration: Math.round(preset.opacityDurationMs * 0.5),
          useNativeDriver: true,
        }),
        Animated.timing(bv, {
          toValue: 0,
          duration: Math.round(preset.opacityDurationMs * 0.5),
          useNativeDriver: true,
        }),
      ]);
      fade.start();
      return () => {
        fade.stop();
      };
    }
    const anim = Animated.sequence([
      Animated.spring(bv, {
        toValue: 1,
        tension: preset.tension,
        friction: preset.friction,
        useNativeDriver: true,
      }),
      Animated.timing(bv, {
        toValue: 0,
        duration: MIDS_DURATIONS.refreshmentOfferSettle,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [bounceBox, servePulseKey, quiet, reduceMotion]);

  const offerSpec = computeBojagiFoldPhysics('refreshment_offer', 1, reduceMotion);
  const AnimView = Animated?.View ?? View;
  const sheetBounceStyle =
    !quiet && bounceBox.val
      ? reduceMotion
        ? {
            opacity: bounceBox.val.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0.9],
            }),
          }
        : {
            transform: [
              {
                scaleX: bounceBox.val.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, offerSpec.bounceScaleX],
                }),
              },
              {
                scaleY: bounceBox.val.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, offerSpec.bounceScaleY],
                }),
              },
            ],
          }
      : undefined;

  const reducedGlowStyle =
    !quiet && reduceMotion && bounceBox.val
      ? {
          opacity: bounceBox.val.interpolate({
            inputRange: [0, 1],
            outputRange: [0, offerSpec.warmthHaloOpacity],
          }),
        }
      : { opacity: 0 };

  const primaryVisitor = quiet ? null : (dayVisits.visitors[0] ?? null);
  const friendEchoLine =
    primaryVisitor && recentRefreshmentId
      ? t('phase1.sheet.friendEcho', {
          name: localizeCastName(primaryVisitor.friendId, activeLocale),
          line: localizeVisitorReaction(primaryVisitor.friendId, recentRefreshmentId, activeLocale),
        })
      : primaryVisitor
        ? t('phase1.sheet.friendEcho', {
            name: localizeCastName(primaryVisitor.friendId, activeLocale),
            line: localizeVisitorGreeting(primaryVisitor.friendId, primaryVisitor.greetingLine, activeLocale),
          })
        : t('phase1.maru.quietLine');

  return (
    <AnimView style={[styles.sheetAnchor, { bottom: bottomOffset }, sheetBounceStyle]} testID="phase1-refreshment-care-sheet">
      <View style={[styles.sheetOuter, depthStyles.dockOuter]}>
        {!quiet && reduceMotion && (
          <AnimView
            pointerEvents="none"
            style={[styles.reducedWarmGlow, reducedGlowStyle]}
            testID="phase7-refreshment-reduced-glow"
          />
        )}
        <View style={[styles.sheetInner, depthStyles.innerHighlight]}>
          {/* 상단 제목 + 실시간 반응 한 줄 + 닫기 (44x44) */}
          <View style={styles.headerRow}>
            <View style={styles.headerTextCol}>
              <KText style={styles.sheetTitle} serif="title" numberOfLines={1}>
                {t('phase1.sheet.title')}
              </KText>
              <KText style={styles.echoLine} numberOfLines={1} testID="phase1-sheet-echo">
                {reactionLine ?? friendEchoLine}
              </KText>
            </View>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                onClose();
              }}
              style={({ pressed }) => [styles.closeBtn, pressedStyle(pressed)]}
              accessibilityRole="button"
              accessibilityLabel={t('phase1.common.close')}
              testID="phase1-sheet-close"
            >
              <KText style={styles.closeText}>{t('phase1.common.close')}</KText>
            </Pressable>
          </View>

          {/* 다과 4종 비-폼 1열 한지 띠 (캐릭터 얼굴 0px 가림 · 카드 스택 0건) */}
          <View style={styles.sectionBlock}>
            <KText style={styles.sectionLabel}>{t('phase1.sheet.refreshmentHeading')}</KText>
            <View style={styles.latticeRow}>
              {REFRESHMENT_LIST.map((item, idx) => {
                const isRecent = recentRefreshmentId === item.id;
                const label = localizeRefreshmentName(item.id as RefreshmentId, activeLocale);
                return (
                  <View key={item.id} style={styles.cellWrap}>
                    {idx > 0 && <View style={styles.vertRule} />}
                    <Pressable
                      onPress={() => {
                        setServePulseKey((k) => k + 1);
                        onServeRefreshment(item.id as RefreshmentId);
                      }}
                      style={({ pressed }) => [styles.refreshmentCell, pressedStyle(pressed)]}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      testID={`phase1-refreshment-${item.id}`}
                    >
                      <View style={styles.cellNameRow}>
                        {isRecent && <View style={styles.activeDot} />}
                        <KText
                          style={[styles.cellName, isRecent && styles.cellNameActive]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.82}
                        >
                          {label}
                        </KText>
                      </View>
                      <View style={[styles.recentRule, isRecent && styles.recentRuleOn]} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.horizRuleStrong} />

          {/* 돌보기 2종 비-폼 1열 */}
          <View style={styles.sectionBlock}>
            <KText style={styles.sectionLabel}>{t('phase1.sheet.careHeading')}</KText>
            <View style={styles.latticeRow}>
              {GENTLE_CARE_LIST.map((item, idx) => {
                const careId = item.id as GentleCareId;
                const careLabel = localizeCareName(careId, activeLocale);
                const careDesc = localizeCareDesc(careId, activeLocale);
                return (
                  <View key={item.id} style={styles.cellWrap}>
                    {idx > 0 && <View style={styles.vertRule} />}
                    <Pressable
                      onPress={() => {
                        onGentleCare(careId);
                      }}
                      style={({ pressed }) => [styles.careCell, pressedStyle(pressed)]}
                      accessibilityRole="button"
                      accessibilityLabel={careLabel}
                      testID={`phase1-care-${item.id}`}
                    >
                      <KText style={styles.cellName} numberOfLines={1}>
                        {careLabel}
                      </KText>
                      <KText style={styles.cellSub} numberOfLines={1}>
                        {careDesc}
                      </KText>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </AnimView>
  );
}

function createRefreshmentStyles(mode: MidsThemeMode) {
  const { colors } = getMidsTheme(mode);
  return StyleSheet.create({
    sheetAnchor: {
      position: 'absolute',
      left: 14,
      right: 14,
      zIndex: 8,
    },
    sheetOuter: {
      backgroundColor: colors.surface.overlay.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.border.rule.hex,
      paddingVertical: 3,
    },
    sheetInner: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.hairline.hex,
      paddingHorizontal: 10,
      paddingTop: 4,
      paddingBottom: 4,
      gap: 2,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.rule.hex,
      paddingBottom: 2,
    },
    headerTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    sheetTitle: {
      fontFamily: SERIF,
      fontSize: 14,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(14),
    },
    echoLine: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.accent.pine.hex,
    },
    closeBtn: {
      minWidth: 44,
      minHeight: 44,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 8,
    },
    closeText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: colors.ink.secondary.hex,
    },
    sectionBlock: {
      gap: 2,
    },
    sectionLabel: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.ink.secondary.hex,
      paddingTop: 2,
    },
    latticeRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
    },
    cellWrap: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'stretch',
      minWidth: 0,
    },
    vertRule: {
      width: StyleSheet.hairlineWidth,
      backgroundColor: colors.border.rule.hex,
      marginVertical: 6,
    },
    horizRuleStrong: {
      height: 1,
      backgroundColor: colors.border.rule.hex,
      marginVertical: 1,
    },
    refreshmentCell: {
      flex: 1,
      minHeight: 44,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 3,
      paddingVertical: 4,
      gap: 4,
    },
    recentRule: {
      width: 22,
      height: 1.5,
      backgroundColor: 'transparent',
    },
    recentRuleOn: {
      backgroundColor: colors.accent.vermilion.hex,
    },
    careCell: {
      flex: 1,
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 8,
      paddingVertical: 2,
      gap: 1,
    },
    cellNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    activeDot: {
      width: 5,
      height: 5,
      borderRadius: 1,
      backgroundColor: colors.accent.vermilion.hex,
      transform: [{ rotate: '45deg' }],
    },
    cellName: {
      fontFamily: SERIF,
      fontSize: 12,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(12),
      flexShrink: 1,
    },
    cellNameActive: {
      color: colors.accent.vermilion.hex,
    },
    cellSub: {
      fontFamily: SANS,
      fontSize: 11,
      color: colors.ink.secondary.hex,
    },
    reducedWarmGlow: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: colors.ambient.teaWarmthHalo.hex,
    },
  });
}

const REFRESHMENT_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof createRefreshmentStyles>>
> = {
  light: createRefreshmentStyles('light'),
  dark: createRefreshmentStyles('dark'),
};
