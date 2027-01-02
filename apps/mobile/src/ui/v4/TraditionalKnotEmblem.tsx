// Mongmangi v4.2c — 4-Color Traditional Korean Maedeup (Ornament Knot) Native Vector Emblem (P1-8 / R2-P0-1).
// - Renders 4 distinct traditional knot silhouettes (Amber Teahouse · Celadon Wanderer · Plum Poet · Indigo Stargazer)
//   using MIDS pigment tokens with pure centered native RN Views (0 Skia Canvas TextureView contention at 2.0x,
//   0px edge clipping, 100% deterministic centering at 1.0x and 2.0x).
// - Zero raw hex/rgba, zero magic durations, zero Hangul literals (MIDS & i18n-static compliant).
import { StyleSheet, View } from 'react-native';
import { MIDS_RADIUS, getMidsTheme, type MidsThemeMode } from '../../design-system';
import type { GrowthBranchId } from '../../raising/growthBranching';

export interface TraditionalKnotEmblemProps {
  readonly branchId: GrowthBranchId;
  readonly themeMode?: MidsThemeMode;
  readonly size?: number;
  readonly testID?: string;
}

function resolveKnotColors(branchId: GrowthBranchId, themeMode: MidsThemeMode) {
  const theme = getMidsTheme(themeMode);
  switch (branchId) {
    case 'amber_teahouse':
      return {
        primary: theme.stones.ochre.hex,
        accent: theme.colors.accent.apricot.hex,
        bg: theme.colors.surface.inkwell.hex,
      };
    case 'celadon_wanderer':
      return {
        primary: theme.stones.celadon.hex,
        accent: theme.colors.accent.pine.hex,
        bg: theme.colors.surface.inkwell.hex,
      };
    case 'plum_poet':
      return {
        primary: theme.colors.accent.vermilion.hex,
        accent: theme.colors.accent.ember.hex,
        bg: theme.colors.surface.inkwell.hex,
      };
    case 'indigo_stargazer':
      return {
        primary: theme.stones.indigo.hex,
        accent: theme.colors.ink.primary.hex,
        bg: theme.colors.surface.inkwell.hex,
      };
  }
}

export function TraditionalKnotEmblem({
  branchId,
  themeMode = 'light',
  size = 30,
  testID,
}: TraditionalKnotEmblemProps) {
  const palette = resolveKnotColors(branchId, themeMode);
  const resolvedTestId = testID ?? `v42-knot-emblem-${branchId}`;
  const safeSize = Number.isFinite(size) && size > 0 ? size : 30;
  const glyphTestId = `v42-knot-glyph-${branchId}`;

  return (
    <View
      style={[
        styles.wrap,
        {
          width: safeSize,
          height: safeSize,
          backgroundColor: palette.bg,
          borderColor: palette.primary,
        },
      ]}
      testID={resolvedTestId}
    >
      <View style={styles.glyphStage} testID={glyphTestId}>
        {branchId === 'amber_teahouse' && (
          <View style={styles.amberCluster}>
            <View style={styles.amberRow}>
              <View style={[styles.amberPetal, { backgroundColor: palette.primary }]} />
              <View style={[styles.amberPetal, { backgroundColor: palette.primary }]} />
            </View>
            <View style={styles.amberRow}>
              <View style={[styles.amberPetal, { backgroundColor: palette.primary }]} />
              <View style={[styles.amberPetal, { backgroundColor: palette.primary }]} />
            </View>
            <View style={[styles.tasselShort, { backgroundColor: palette.accent }]} />
          </View>
        )}

        {branchId === 'celadon_wanderer' && (
          <View style={styles.centeredStack}>
            <View
              style={[
                styles.celadonOuterDiamond,
                { borderColor: palette.primary, backgroundColor: palette.bg },
              ]}
            >
              <View style={[styles.celadonInnerDot, { backgroundColor: palette.accent }]} />
            </View>
            <View style={[styles.tasselShort, { backgroundColor: palette.primary }]} />
          </View>
        )}

        {branchId === 'plum_poet' && (
          <View style={styles.centeredStack}>
            <View style={styles.plumWingRow}>
              <View style={[styles.plumWing, { backgroundColor: palette.primary }]} />
              <View style={[styles.plumCore, { backgroundColor: palette.accent }]} />
              <View style={[styles.plumWing, { backgroundColor: palette.primary }]} />
            </View>
            <View style={[styles.tasselShort, { backgroundColor: palette.primary }]} />
          </View>
        )}

        {branchId === 'indigo_stargazer' && (
          <View style={styles.centeredStack}>
            <View style={styles.starStage}>
              <View style={[styles.starSquare, { backgroundColor: palette.primary }]} />
              <View
                style={[
                  styles.starSquare,
                  styles.starRotated,
                  { backgroundColor: palette.primary },
                ]}
              />
              <View style={[styles.starCore, { backgroundColor: palette.bg }]} />
            </View>
            <View style={[styles.tasselShort, { backgroundColor: palette.primary }]} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: MIDS_RADIUS.seal,
    borderWidth: 1.5,
    padding: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  glyphStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredStack: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  amberCluster: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1.5,
  },
  amberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1.5,
  },
  amberPetal: {
    width: 5.5,
    height: 5.5,
    borderRadius: MIDS_RADIUS.pill,
  },
  celadonOuterDiamond: {
    width: 11,
    height: 11,
    borderRadius: 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '45deg' }],
  },
  celadonInnerDot: {
    width: 4,
    height: 4,
    borderRadius: 1,
  },
  plumWingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  plumWing: {
    width: 6,
    height: 9,
    borderRadius: MIDS_RADIUS.pill,
  },
  plumCore: {
    width: 3,
    height: 6,
    borderRadius: MIDS_RADIUS.pill,
  },
  starStage: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starSquare: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: 1.5,
  },
  starRotated: {
    transform: [{ rotate: '45deg' }],
  },
  starCore: {
    width: 3.5,
    height: 3.5,
    borderRadius: MIDS_RADIUS.pill,
  },
  tasselShort: {
    width: 2,
    height: 4,
    borderRadius: 1,
  },
});
