// v5.0 7-Zone Living Hanok Estate Router Screen
// - Strictly 1 mounted zone at a time (RAM/Skia budget + 0% indoor rain leak guarantee).
// - West <-> East navigation + MiniFloorplan jump + 320–420ms SlidingDoorTransition.
// - Full iOS Dynamic Island & Home Indicator SafeArea handling.
import React, { useCallback, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getEntitlementState, type EntitlementState } from './entitlements';
import {
  getAdjacentZone,
  getHanokZone,
  resolveZoneNavigation,
  type HanokZoneSpec,
} from './hanokZones';
import { HANOK_LEXICON } from './lexicon';
import type { HanokZoneId } from './types';
import { MiniFloorplan } from './components/MiniFloorplan';
import { SlidingDoorTransition } from './components/SlidingDoorTransition';
import { useSafeInsetsSafe } from './components/safeAreaSafe';

export interface HanokEstateScreenProps {
  readonly initialZone?: HanokZoneId;
  readonly initialPreviewLockedZone?: HanokZoneId | null;
  readonly entitlements?: EntitlementState;
  readonly onZoneChange?: (zone: HanokZoneId) => void;
  readonly renderZoneContent?: (zone: HanokZoneSpec) => ReactNode;
}

export function HanokEstateScreen({
  initialZone = 'maru',
  initialPreviewLockedZone = null,
  entitlements = getEntitlementState(),
  onZoneChange,
  renderZoneContent,
}: HanokEstateScreenProps) {
  const insets = useSafeInsetsSafe();
  const [activeZone, setActiveZone] = useState<HanokZoneId>(initialZone);
  const [previewLockedZone, setPreviewLockedZone] = useState<HanokZoneId | null>(
    initialPreviewLockedZone,
  );
  const [doorActive, setDoorActive] = useState(false);

  const navigateTo = useCallback(
    (target: HanokZoneId) => {
      const outcome = resolveZoneNavigation(activeZone, target, entitlements);
      setPreviewLockedZone(outcome.previewLockedZone);
      if (outcome.shouldSlideDoor) {
        setDoorActive(true);
        setActiveZone(outcome.activeZone);
        onZoneChange?.(outcome.activeZone);
      }
    },
    [activeZone, entitlements, onZoneChange],
  );

  const handleStep = useCallback(
    (direction: 'west' | 'east') => {
      const next = getAdjacentZone(activeZone, direction);
      navigateTo(next);
    },
    [activeZone, navigateTo],
  );

  const currentSpec = getHanokZone(activeZone);
  const lockedSpec = previewLockedZone ? getHanokZone(previewLockedZone) : null;

  return (
    <View testID="hanok-estate-screen" style={[styles.root, { backgroundColor: currentSpec.accentBg }]}>
      <MiniFloorplan
        activeZone={activeZone}
        entitlements={entitlements}
        onSelectZone={navigateTo}
      />

      {/* Strictly 1 mounted zone at a time */}
      <View
        key={currentSpec.id}
        testID={`hanok-zone-mounted-${currentSpec.id}`}
        style={[
          styles.stage,
          {
            paddingLeft: Math.max(insets.left, 12),
            paddingRight: Math.max(insets.right, 12),
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <View style={styles.zoneHeader}>
          <Text testID="hanok-active-zone-title" style={styles.zoneTitle}>
            {currentSpec.labelKo}
          </Text>
          <Text style={styles.zoneTheme}>{currentSpec.themeKo}</Text>
        </View>

        <View style={styles.zoneBody}>
          {renderZoneContent ? (
            renderZoneContent(currentSpec)
          ) : (
            <View testID={`hanok-zone-placeholder-${currentSpec.id}`} style={styles.defaultRoomCard}>
              <Text style={styles.roomHint} numberOfLines={1}>
                {currentSpec.isIndoor ? '따뜻한 실내 한옥 공간이에요' : '바람과 계절이 머무는 바깥 공간이에요'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.edgeNavRow}>
          <Pressable
            testID="hanok-step-west"
            accessibilityRole="button"
            accessibilityLabel="서쪽 방으로 이동"
            onPress={() => handleStep('west')}
            style={styles.stepButton}
          >
            <Text style={styles.stepButtonText}>서쪽 방</Text>
          </Pressable>
          <Pressable
            testID="hanok-step-east"
            accessibilityRole="button"
            accessibilityLabel="동쪽 방으로 이동"
            onPress={() => handleStep('east')}
            style={styles.stepButton}
          >
            <Text style={styles.stepButtonText}>동쪽 방</Text>
          </Pressable>
        </View>
      </View>

      {lockedSpec && (
        <View
          testID="hanok-key-preview-card"
          style={[styles.previewCard, { bottom: Math.max(insets.bottom, 16) + 56 }]}
        >
          <Text style={styles.previewTitle}>{HANOK_LEXICON.hanokKeyTitle}</Text>
          <Text style={styles.previewDesc} numberOfLines={2}>
            {lockedSpec.labelKo}은 ₩4,900 한옥 온채 열쇠로 평생 열어 둘 수 있어요.
          </Text>
          <Pressable
            testID="hanok-key-preview-close"
            accessibilityRole="button"
            accessibilityLabel="미리보기 닫기"
            onPress={() => setPreviewLockedZone(null)}
            style={styles.previewClose}
          >
            <Text style={styles.previewCloseText}>다음에 볼게요</Text>
          </Pressable>
        </View>
      )}

      <SlidingDoorTransition
        active={doorActive}
        durationMs={currentSpec.doorTransitionMs}
        zoneLabelKo={currentSpec.labelKo}
        onTransitionComplete={() => setDoorActive(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stage: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  zoneHeader: {
    alignItems: 'center',
    gap: 2,
  },
  zoneTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  zoneTheme: {
    fontSize: 12,
    color: '#6E563E',
  },
  zoneBody: {
    flex: 1,
    justifyContent: 'center',
  },
  defaultRoomCard: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(251, 246, 236, 0.85)',
  },
  roomHint: {
    fontSize: 13,
    color: '#4A3623',
  },
  edgeNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  stepButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 246, 236, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    justifyContent: 'center',
  },
  stepButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4A3623',
  },
  previewCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: '#8B6847',
    gap: 8,
    zIndex: 25,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  previewDesc: {
    fontSize: 13,
    color: '#5C4430',
  },
  previewClose: {
    alignSelf: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
  },
  previewCloseText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2B1B',
  },
});
