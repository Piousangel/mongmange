// Mongmangi v4.2 — Day 7 "My First Week Bojagi" Recap Card (9:16 Shareable · Zero Guilt · Week 2 Teaser).
// - Summarizes collected postcards, unlocked seals, quiet night line excerpt, and visiting Mungsildan friends.
// - 100% MIDS tokens, zero raw colors/durations, zero Hangul literals (i18n-static compliant).
import { useState } from 'react';
import { Image, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_RADIUS,
  MIDS_SPACING,
  getMidsStateStyle,
  getMidsTheme,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, tIn, type Locale } from '../../i18n';
import {
  buildWeeklyBojagiRecapSharePayload,
  getV42DestinationName,
  type WeeklyBojagiRecapData,
  type WeeklyBojagiRecapSharePayload,
} from '../../raising/v42Journey';
import { resolvePhaseBFriendPortraitSource } from '../../ui/motion/dioramaR4Assets';
import { resolveV42PostcardSource } from '../../ui/motion/phaseCLivingAssets';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { localizeCastName } from './phase1LocaleText';

export interface WeeklyBojagiRecapSheetProps {
  readonly recap: WeeklyBojagiRecapData;
  readonly ownerNickname?: string;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly locale?: Locale;
  readonly onShareRecap?: (payload: WeeklyBojagiRecapSharePayload) => void;
  readonly onClose: () => void;
}

export function WeeklyBojagiRecapSheet({
  recap,
  ownerNickname = '',
  quiet = false,
  reduceMotion = false,
  themeMode = 'light',
  locale,
  onShareRecap,
  onClose,
}: WeeklyBojagiRecapSheetProps) {
  const insets = useSafeAreaInsets();
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [shareFallbackText, setShareFallbackText] = useState<string | null>(null);
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = RECAP_STYLES_BY_THEME[midsTheme.mode];
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;

  const topPad = Math.max(insets.top + 12, MIDS_SPACING.ribbonTopMin);
  const bottomPad = Math.max(insets.bottom + 16, MIDS_SPACING.ribbonBottomMin);

  const handleSharePress = () => {
    if (quiet) return;
    const payload = buildWeeklyBojagiRecapSharePayload(recap, ownerNickname, activeLocale);
    if (onShareRecap) {
      onShareRecap(payload);
      setShareStatus(tIn(activeLocale, 'v42.recap.shareDone'));
      setShareFallbackText(null);
      return;
    }
    if (typeof Share?.share === 'function') {
      void Share.share({ title: payload.title, message: payload.text })
        .then(() => {
          setShareStatus(tIn(activeLocale, 'v42.recap.shareDone'));
          setShareFallbackText(null);
        })
        .catch(() => {
          setShareStatus(tIn(activeLocale, 'v42.recap.shareFallback'));
          setShareFallbackText(payload.text);
        });
      return;
    }
    setShareStatus(tIn(activeLocale, 'v42.recap.shareFallback'));
    setShareFallbackText(payload.text);
  };

  return (
    <View style={styles.root} testID="v42-weekly-bojagi-recap">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPad, paddingBottom: bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <KText style={styles.title} serif="title">
            {tIn(activeLocale, 'v42.recap.title')}
          </KText>
          <KText style={styles.subtitle}>{tIn(activeLocale, 'v42.recap.subtitle')}</KText>

          <View style={styles.statsPill}>
            <KText style={styles.statsText}>
              {tIn(activeLocale, 'v42.recap.statsLine', {
                postcards: recap.postcardCount,
                seals: recap.unlockedSealCount,
                nights: recap.nightEntryCount,
              })}
            </KText>
          </View>

          {/* Featured 9:16 postcards gathered across the week */}
          {recap.featuredDestinations.length > 0 && (
            <View style={styles.postcardStrip} testID="v42-weekly-recap-postcards">
              {recap.featuredDestinations.map((destId) => (
                <View key={destId} style={styles.postcardThumbWrap}>
                  <Image
                    source={resolveV42PostcardSource(destId)}
                    style={styles.postcardThumb}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                  <KText style={styles.postcardCaption} numberOfLines={1}>
                    {getV42DestinationName(destId, activeLocale)}
                  </KText>
                </View>
              ))}
            </View>
          )}

          {/* Quiet night line excerpt */}
          <View style={styles.section}>
            <KText style={styles.sectionHeading}>
              {tIn(activeLocale, 'v42.recap.nightExcerptHeading')}
            </KText>
            <KText style={styles.excerptText} serif="title">
              {recap.nightExcerpt ?? tIn(activeLocale, 'v42.recap.nightExcerptEmpty')}
            </KText>
          </View>

          {/* Visiting Mungsil friends */}
          {recap.visitedFriends.length > 0 && (
            <View style={styles.section}>
              <KText style={styles.sectionHeading}>
                {tIn(activeLocale, 'v42.recap.friendsHeading')}
              </KText>
              <View style={styles.friendRow}>
                {recap.visitedFriends.map((fid) => (
                  <View key={fid} style={styles.friendChip}>
                    <Image
                      source={resolvePhaseBFriendPortraitSource(fid)}
                      style={styles.friendAvatar}
                      resizeMode="cover"
                      accessibilityIgnoresInvertColors
                    />
                    <KText style={styles.friendName} numberOfLines={1}>
                      {localizeCastName(fid, activeLocale)}
                    </KText>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Week 2 calm teaser */}
          <View style={styles.teaserBox} testID="v42-weekly-recap-week2-teaser">
            <KText style={styles.teaserText}>{recap.week2Teaser}</KText>
          </View>

          <View style={styles.actions}>
            {!quiet && (
              <Pressable
                onPress={handleSharePress}
                style={({ pressed }) => [styles.primaryBtn, pressedStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'v42.recap.shareBtn')}
                testID="v42-weekly-recap-share-btn"
              >
                <KText style={styles.primaryBtnText}>
                  {tIn(activeLocale, 'v42.recap.shareBtn')}
                </KText>
              </Pressable>
            )}

            {shareStatus && (
              <KText style={styles.subtitle} testID="v42-weekly-recap-share-status">
                {shareStatus}
              </KText>
            )}

            {shareFallbackText && (
              <TextInput
                value={shareFallbackText}
                editable={false}
                multiline
                selectTextOnFocus
                accessibilityLabel={tIn(activeLocale, 'v42.recap.shareBtn')}
                style={styles.shareFallbackInput}
                testID="v42-weekly-recap-share-fallback"
              />
            )}

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.secondaryBtn, pressedStyle(pressed)]}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'v42.recap.closeBtn')}
              testID="v42-weekly-recap-close-btn"
            >
              <KText style={styles.secondaryBtnText}>
                {tIn(activeLocale, 'v42.recap.closeBtn')}
              </KText>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function buildRecapStyles(mode: MidsThemeMode) {
  const c = MIDS_COLORS[mode];
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.surface.paper.hex,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: MIDS_SPACING.lg,
    },
    card: {
      borderRadius: MIDS_RADIUS.sheet,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.hanjiCard.hex,
      padding: MIDS_SPACING.lg,
      gap: MIDS_SPACING.md,
    },
    title: {
      fontFamily: SERIF,
      fontSize: 22,
      color: c.ink.primary.hex,
      textAlign: 'center',
      letterSpacing: track.serif(22),
    },
    subtitle: {
      fontFamily: SANS,
      fontSize: 13,
      color: c.ink.secondary.hex,
      textAlign: 'center',
    },
    statsPill: {
      alignSelf: 'center',
      paddingHorizontal: MIDS_SPACING.md,
      paddingVertical: MIDS_SPACING.xs,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.surface.inkwell.hex,
    },
    statsText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    postcardStrip: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: MIDS_SPACING.sm,
    },
    postcardThumbWrap: {
      width: 72,
      alignItems: 'center',
      gap: 4,
    },
    postcardThumb: {
      width: 72,
      height: 112,
      borderRadius: MIDS_RADIUS.chip,
    },
    postcardCaption: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    section: {
      gap: 6,
      paddingTop: MIDS_SPACING.xs,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border.hairline.hex,
    },
    sectionHeading: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.muted.hex,
    },
    excerptText: {
      fontFamily: SERIF,
      fontSize: 15,
      lineHeight: 22,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(15),
    },
    friendRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: MIDS_SPACING.sm,
    },
    friendChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.surface.inkwell.hex,
    },
    friendAvatar: {
      width: 24,
      height: 24,
      borderRadius: MIDS_RADIUS.pill,
    },
    friendName: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.primary.hex,
    },
    teaserBox: {
      padding: MIDS_SPACING.sm,
      borderRadius: MIDS_RADIUS.card,
      backgroundColor: c.surface.inkwell.hex,
    },
    teaserText: {
      fontFamily: SANS,
      fontSize: 12,
      color: c.ink.secondary.hex,
      textAlign: 'center',
    },
    actions: {
      gap: MIDS_SPACING.xs,
      marginTop: 4,
    },
    primaryBtn: {
      minHeight: MIDS_SPACING.touchMin + 4,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.accent.apricot.hex,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.md,
    },
    primaryBtnText: {
      fontFamily: SANS,
      fontSize: 14,
      fontWeight: '700',
      color: c.ink.onAccent.hex,
    },
    secondaryBtn: {
      minHeight: MIDS_SPACING.touchMin,
      borderRadius: MIDS_RADIUS.pill,
      borderWidth: 1,
      borderColor: c.border.default.hex,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.md,
    },
    secondaryBtnText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '600',
      color: c.ink.primary.hex,
    },
    shareFallbackInput: {
      minHeight: 76,
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: MIDS_SPACING.xs,
      borderRadius: MIDS_RADIUS.card,
      borderWidth: 1,
      borderColor: c.border.default.hex,
      backgroundColor: c.surface.inkwell.hex,
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: c.ink.primary.hex,
    },
  });
}

const RECAP_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof buildRecapStyles>>
> = {
  light: buildRecapStyles('light'),
  dark: buildRecapStyles('dark'),
};
