// Mongmangi v4.2b — 4-Color Traditional Korean Maedeup (Ornament Knot) Vector Emblem (P1-8).
// - Renders 4 distinct traditional knot silhouettes (Amber Teahouse · Celadon Wanderer · Plum Poet · Indigo Stargazer)
//   using MIDS pigment tokens via Skia runtime (with crisp native View geometric fallback when Skia is unavailable).
// - Zero raw hex/rgba, zero magic durations, zero Hangul literals (MIDS & i18n-static compliant).
import { StyleSheet, View } from 'react-native';
import { MIDS_RADIUS, getMidsTheme, type MidsThemeMode } from '../../design-system';
import type { GrowthBranchId } from '../../raising/growthBranching';
import { getSkiaRuntime } from './skiaRuntimeSafe';

export interface TraditionalKnotEmblemProps {
  readonly branchId: GrowthBranchId;
  readonly themeMode?: MidsThemeMode;
  readonly size?: number;
  readonly testID?: string;
}

const KNOT_PATHS: Readonly<Record<GrowthBranchId, string>> = {
  // Maehwa (Amber Teahouse) 4-petal traditional maedeup knot + twin tassels (filled 32x32)
  amber_teahouse:
    'M16 3 C18.8 3 20.5 6.4 18.4 9.5 C21.5 7.4 25 9.1 25 12 C25 14.9 21.5 16.6 18.4 14.5 C20.5 17.6 18.8 21 16 21 C13.2 21 11.5 17.6 13.6 14.5 C10.5 16.6 7 14.9 7 12 C7 9.1 10.5 7.4 13.6 9.5 C11.5 6.4 13.2 3 16 3 Z M13 22 L15 22 L14 29 L12 29 Z M17 22 L19 22 L20 29 L18 29 Z',
  // Gukhwa (Celadon Wanderer) woven diamond chrysanthemum knot + twin tassels (filled 32x32)
  celadon_wanderer:
    'M16 3 L25 12 L16 21 L7 12 Z M16 7.5 L11.5 12 L16 16.5 L20.5 12 Z M13.5 22 L15.5 22 L14.5 29 L12.5 29 Z M16.5 22 L18.5 22 L19.5 29 L17.5 29 Z',
  // Nabi (Plum Poet) traditional butterfly maedeup knot + central tassel (filled 32x32)
  plum_poet:
    'M16 11 C12 5 5 7 5 12.5 C5 17 11 18.5 16 15.5 C21 18.5 27 17 27 12.5 C27 7 20 5 16 11 Z M12.5 18.5 C13.5 22 18.5 22 19.5 18.5 L17.5 29 L14.5 29 Z',
  // Byeol (Indigo Stargazer) 8-point lantern star knot + dual cords (filled 32x32)
  indigo_stargazer:
    'M16 3 L18.8 9.2 L25.5 9.2 L20.2 13.4 L22.2 20 L16 16 L9.8 20 L11.8 13.4 L6.5 9.2 L13.2 9.2 Z M13 21.5 L15 21.5 L14 29 L12 29 Z M17 21.5 L19 21.5 L20 29 L18 29 Z',
};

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
  size = 32,
  testID,
}: TraditionalKnotEmblemProps) {
  const palette = resolveKnotColors(branchId, themeMode);
  const skia = getSkiaRuntime();
  const resolvedTestId = testID ?? `v42-knot-emblem-${branchId}`;

  if (skia && skia.Canvas && skia.Path) {
    const { Canvas, Path } = skia;
    return (
      <View
        style={[
          styles.wrap,
          {
            width: size,
            height: size,
            backgroundColor: palette.bg,
            borderColor: palette.primary,
          },
        ]}
        testID={resolvedTestId}
      >
        <Canvas style={{ width: size, height: size }}>
          <Path
            path={KNOT_PATHS[branchId]}
            color={palette.primary}
            transform={[{ scale: size / 32 }]}
          />
        </Canvas>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          backgroundColor: palette.bg,
          borderColor: palette.primary,
        },
      ]}
      testID={resolvedTestId}
    >
      <View
        style={[
          styles.fallbackDiamond,
          {
            borderColor: palette.primary,
            backgroundColor: palette.accent,
          },
        ]}
      />
      <View style={[styles.fallbackCord, { backgroundColor: palette.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: MIDS_RADIUS.seal,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fallbackDiamond: {
    width: 11,
    height: 11,
    borderRadius: 3,
    borderWidth: 1.5,
    transform: [{ rotate: '45deg' }],
  },
  fallbackCord: {
    width: 2,
    height: 7,
    marginTop: 1,
    borderRadius: 1,
  },
});
