// v5.0 Mini Hanok Floorplan (Standalone Bar + 7-Zone Dimmed Architectural Modal Sheet with Integrated Hanok Key Preview)
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { EntitlementState } from '../entitlements';
import { HANOK_ZONES, canEnterZone, getHanokZone } from '../hanokZones';
import {
  HANOK_LEXICON,
  formatKeyPreviewDescription,
  formatZoneFloorplanA11y,
} from '../lexicon';
import type { HanokZoneId } from '../types';
import { useSafeInsetsSafe } from './safeAreaSafe';

export interface MiniFloorplanProps {
  readonly activeZone: HanokZoneId;
  readonly entitlements: EntitlementState;
  readonly onSelectZone: (zone: HanokZoneId) => void;
}

export function MiniFloorplan({ activeZone, entitlements, onSelectZone }: MiniFloorplanProps) {
  const insets = useSafeInsetsSafe();

  return (
    <View
      testID="mini-floorplan"
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 10),
          paddingLeft: Math.max(insets.left, 10),
          paddingRight: Math.max(insets.right, 10),
        },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {HANOK_ZONES.map((zone) => {
          const isActive = zone.id === activeZone;
          const unlocked = canEnterZone(zone.id, entitlements);
          return (
            <Pressable
              key={zone.id}
              testID={`mini-floorplan-${zone.id}`}
              accessibilityRole="button"
              accessibilityLabel={formatZoneFloorplanA11y(zone.labelKo, unlocked)}
              accessibilityState={{ selected: isActive }}
              hitSlop={4}
              onPress={() => onSelectZone(zone.id)}
              style={[
                styles.cell,
                isActive && styles.cellActive,
                !unlocked && styles.cellLocked,
              ]}
            >
              <Text
                style={[styles.cellText, isActive && styles.cellTextActive]}
                maxFontSizeMultiplier={1.35}
                textBreakStrategy="balanced"
                lineBreakStrategyIOS="hangul-word"
              >
                {zone.shortLabelKo}
                {unlocked ? '' : HANOK_LEXICON.keyBadgeSuffix}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export interface MiniFloorplanModalProps {
  readonly activeZone: HanokZoneId;
  readonly entitlements: EntitlementState;
  readonly previewLockedZone: HanokZoneId | null;
  readonly onSelectZone: (zone: HanokZoneId) => void;
  readonly onDismissLockedPreview: () => void;
  readonly onClose: () => void;
  readonly onOpenMonetizationPreview?: () => void;
}

/**
 * P0-4 (v5-09): Fullscreen dimmed-backdrop 7-Zone Mini Hanok Floorplan modal.
 * Displays all 7 Hanok rooms in a clean wrap-safe 2-column architectural grid (zero right-edge tab clipping!)
 * and integrates the gentle ₩4,900 Hanok Key preview inside the same modal with 0px underlying CTA collision.
 */
export function MiniFloorplanModal({
  activeZone,
  entitlements,
  previewLockedZone,
  onSelectZone,
  onDismissLockedPreview,
  onClose,
  onOpenMonetizationPreview,
}: MiniFloorplanModalProps) {
  const insets = useSafeInsetsSafe();
  const lockedSpec = previewLockedZone ? getHanokZone(previewLockedZone) : null;

  return (
    <View
      testID="hanok-floorplan-modal"
      style={[
        styles.modalBackdrop,
        {
          paddingTop: Math.max(insets.top, 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 12,
          paddingLeft: Math.max(insets.left, 16),
          paddingRight: Math.max(insets.right, 16),
        },
      ]}
    >
      <View style={styles.modalCard}>
        <View style={styles.modalHeader}>
          <View style={styles.modalHeaderText}>
            <Text
              style={styles.modalTitle}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {HANOK_LEXICON.floorplanTitle}
            </Text>
            <Text
              style={styles.modalSubtitle}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {HANOK_LEXICON.floorplanSubtitle}
            </Text>
          </View>
          <Pressable
            testID="hanok-floorplan-close-btn"
            accessibilityRole="button"
            accessibilityLabel={HANOK_LEXICON.sheetCloseA11y}
            hitSlop={6}
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Text style={styles.closeBtnText} maxFontSizeMultiplier={1.35}>
              {HANOK_LEXICON.sheetCloseLabel}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.modalScrollContent}
        >
          <View style={styles.grid}>
            {HANOK_ZONES.map((zone) => {
              const isActive = zone.id === activeZone;
              const unlocked = canEnterZone(zone.id, entitlements);
              return (
                <Pressable
                  key={zone.id}
                  testID={`mini-floorplan-${zone.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={formatZoneFloorplanA11y(zone.labelKo, unlocked)}
                  accessibilityState={{ selected: isActive }}
                  hitSlop={4}
                  onPress={() => onSelectZone(zone.id)}
                  style={[
                    styles.gridTile,
                    isActive && styles.gridTileActive,
                    !unlocked && styles.gridTileLocked,
                  ]}
                >
                  <Text
                    style={[styles.gridTileTitle, isActive && styles.gridTileTitleActive]}
                    maxFontSizeMultiplier={1.35}
                    textBreakStrategy="balanced"
                    lineBreakStrategyIOS="hangul-word"
                  >
                    {zone.labelKo}
                  </Text>
                  <Text
                    style={[styles.gridTileMeta, isActive && styles.gridTileMetaActive]}
                    maxFontSizeMultiplier={1.3}
                    textBreakStrategy="balanced"
                    lineBreakStrategyIOS="hangul-word"
                  >
                    {unlocked ? zone.themeKo : `${zone.shortLabelKo}${HANOK_LEXICON.keyBadgeSuffix}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {lockedSpec && (
            <View testID="hanok-key-preview-card" style={styles.previewBox}>
              <Text
                style={styles.previewTitle}
                textBreakStrategy="balanced"
                lineBreakStrategyIOS="hangul-word"
              >
                {HANOK_LEXICON.hanokKeyTitle}
              </Text>
              <Text
                style={styles.previewDesc}
                textBreakStrategy="balanced"
                lineBreakStrategyIOS="hangul-word"
              >
                {formatKeyPreviewDescription(lockedSpec.labelKo)}
              </Text>
              <View style={styles.previewActionsRow}>
                {onOpenMonetizationPreview ? (
                  <Pressable
                    testID="hanok-key-preview-open-monetization"
                    accessibilityRole="button"
                    accessibilityLabel={HANOK_LEXICON.hanokKeyTitle}
                    hitSlop={6}
                    onPress={onOpenMonetizationPreview}
                    style={styles.previewUpgradeBtn}
                  >
                    <Text style={styles.previewCloseText} maxFontSizeMultiplier={1.35}>
                      {HANOK_LEXICON.hanokKeyTitle}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  testID="hanok-key-preview-close"
                  accessibilityRole="button"
                  accessibilityLabel={HANOK_LEXICON.keyPreviewCloseA11y}
                  hitSlop={6}
                  onPress={onDismissLockedPreview}
                  style={styles.previewClose}
                >
                  <Text style={styles.previewCloseText} maxFontSizeMultiplier={1.35}>
                    {HANOK_LEXICON.keyPreviewCloseLabel}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingBottom: 8,
    backgroundColor: 'rgba(247, 240, 228, 0.92)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 104, 71, 0.22)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  cell: {
    minHeight: 44,
    minWidth: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: '#FBF6EC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  cellLocked: {
    backgroundColor: '#ECE2D2',
    borderColor: '#B6A48E',
  },
  cellText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A3623',
  },
  cellTextActive: {
    color: '#FBF6EC',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(26, 20, 15, 0.56)',
    justifyContent: 'center',
    zIndex: 40,
  },
  modalCard: {
    maxHeight: '84%',
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: '#9A744F',
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalHeaderText: {
    flex: 1,
    gap: 2,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  modalSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    color: '#5C4430',
  },
  closeBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#C5B39B',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  modalScrollContent: {
    gap: 12,
    paddingBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridTile: {
    width: '48%',
    minHeight: 54,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F4ECDD',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    justifyContent: 'center',
    gap: 2,
  },
  gridTileActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  gridTileLocked: {
    backgroundColor: '#EAE0CF',
    borderColor: '#B6A48E',
  },
  gridTileTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  gridTileTitleActive: {
    color: '#FBF6EC',
  },
  gridTileMeta: {
    fontSize: 11,
    color: '#584533',
  },
  gridTileMetaActive: {
    color: '#EFE4D0',
  },
  previewBox: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#F2E7D3',
    borderWidth: 1,
    borderColor: '#9A744F',
    gap: 8,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  previewDesc: {
    fontSize: 13,
    lineHeight: 20,
    color: '#4A3623',
  },
  previewActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  previewUpgradeBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#8B5A2B',
    justifyContent: 'center',
  },
  previewClose: {
    alignSelf: 'flex-end',
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#5B4028',
    justifyContent: 'center',
  },
  previewCloseText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF6EC',
  },
});
