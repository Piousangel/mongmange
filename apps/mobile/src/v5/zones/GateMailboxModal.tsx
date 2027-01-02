// v5.0 Phase 5 Session 1 — Gate Outing Mailbox Modal (Arrived Postcards + Tactile Farewell)
// - Lets players browse arrived gate outing postcards (real 9:16 WebP art) and wave farewell for a new outing.
// - Plays `wood_door_slide` + `persimmon_cloth` CC0 foley and tactile haptics.
import React, { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { V5_GATE_MAILBOX_COPY, formatGateMailboxBadge } from '../../i18n/v5Phase5Copy';
import { useSafeInsetsSafe } from '../components/safeAreaSafe';
import { HANOK_LEXICON } from '../lexicon';
import { triggerTactileHaptic } from '../motion/reanimatedExtras';
import { triggerHanokHaptic } from '../motion-pod/hapticEngine';
import type { V5TripState } from '../types';
import { V5_PHASE2_OUTING_POSTCARDS } from '../v5Phase2Assets';

export interface GateMailboxModalProps {
  readonly trip: V5TripState;
  readonly onSendNewOuting: () => void;
  readonly onClose: () => void;
}

export function GateMailboxModal({
  trip,
  onSendNewOuting,
  onClose,
}: GateMailboxModalProps) {
  const insets = useSafeInsetsSafe();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const postcards = V5_PHASE2_OUTING_POSTCARDS;
  const activePostcard = postcards[selectedIndex] ?? postcards[0]!;

  const handleFarewell = useCallback(() => {
    if (trip.active) return;
    void triggerTactileHaptic('medium');
    void triggerHanokHaptic('warm_tap');
    void playFoley('persimmon_cloth', { loop: false });
    void playFoley('wood_door_slide', { loop: false });
    onSendNewOuting();
  }, [onSendNewOuting, trip.active]);

  return (
    <View
      testID="hanok-gate-mailbox-modal"
      style={[
        styles.backdrop,
        {
          paddingTop: Math.max(insets.top, 12) + 8,
          paddingBottom: Math.max(insets.bottom, 16) + 8,
          paddingLeft: Math.max(insets.left, 14),
          paddingRight: Math.max(insets.right, 14),
        },
      ]}
    >
      <View testID="hanok-gate-mailbox-card" style={styles.modalCard}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title} maxFontSizeMultiplier={1.3}>
              {V5_GATE_MAILBOX_COPY.modalTitle}
            </Text>
            <Text style={styles.subtitle} maxFontSizeMultiplier={1.2}>
              {formatGateMailboxBadge(postcards.length)}
            </Text>
          </View>
          <Pressable
            testID="gate-mailbox-close-btn"
            accessibilityRole="button"
            accessibilityLabel={HANOK_LEXICON.sheetCloseA11y}
            hitSlop={6}
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Text style={styles.closeBtnText} maxFontSizeMultiplier={1.3}>
              {HANOK_LEXICON.sheetCloseLabel}
            </Text>
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Postcard selector pills */}
          <View style={styles.selectorRow}>
            {postcards.map((card, idx) => {
              const selected = idx === selectedIndex;
              return (
                <Pressable
                  key={card.id}
                  testID={`gate-mailbox-pill-${idx}`}
                  accessibilityRole="button"
                  accessibilityLabel={card.titleKo}
                  accessibilityState={{ selected }}
                  hitSlop={4}
                  onPress={() => {
                    void triggerTactileHaptic('selection');
                    void triggerHanokHaptic('warm_tap');
                    setSelectedIndex(idx);
                  }}
                  style={[styles.pillBtn, selected && styles.pillBtnActive]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.pillText, selected && styles.pillTextActive]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {card.titleKo}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Active 9:16 Non-Cropped Portrait Postcard Preview */}
          <View testID="gate-mailbox-active-postcard" style={styles.previewCard}>
            <View style={styles.postcardFrame}>
              <Image
                source={activePostcard.source}
                resizeMode="contain"
                style={styles.postcardImage}
              />
            </View>
            <Text style={styles.postcardTitle} maxFontSizeMultiplier={1.3}>
              {activePostcard.titleKo}
            </Text>
            <Text
              style={styles.postcardCaption}
              maxFontSizeMultiplier={1.2}
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="hangul-word"
            >
              {activePostcard.captionKo}
            </Text>
          </View>

          {/* Tactile New Outing Farewell CTA */}
          <Pressable
            testID="gate-mailbox-farewell-btn"
            accessibilityRole="button"
            accessibilityLabel={V5_GATE_MAILBOX_COPY.farewellA11y}
            accessibilityState={{ disabled: trip.active }}
            disabled={trip.active}
            hitSlop={6}
            onPress={handleFarewell}
            style={[styles.farewellBtn, trip.active && styles.farewellBtnDisabled]}
          >
            <Text
              style={[styles.farewellBtnText, trip.active && styles.farewellBtnTextDisabled]}
              maxFontSizeMultiplier={1.3}
            >
              {trip.active
                ? V5_GATE_MAILBOX_COPY.farewellDoneLabel
                : V5_GATE_MAILBOX_COPY.farewellCta}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(26, 20, 15, 0.58)',
    justifyContent: 'center',
    zIndex: 40,
  },
  modalCard: {
    maxHeight: '92%',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: '#9A744F',
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#7A3E1D',
  },
  closeBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#9A744F',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 6,
  },
  selectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pillBtn: {
    width: '48.8%',
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.28)',
    justifyContent: 'center',
  },
  pillBtnActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  pillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  pillTextActive: {
    color: '#FBF6EC',
  },
  previewCard: {
    alignItems: 'center',
    padding: 10,
    borderRadius: 14,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: '#D4C2A8',
    gap: 6,
  },
  postcardFrame: {
    width: 126,
    height: 224,
    aspectRatio: 9 / 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
    backgroundColor: '#EFE4D0',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  postcardImage: {
    width: 126,
    height: 224,
    aspectRatio: 9 / 16,
  },
  postcardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#3B2B1B',
    textAlign: 'center',
  },
  postcardCaption: {
    fontSize: 12,
    lineHeight: 17,
    color: '#5C4430',
    textAlign: 'center',
  },
  farewellBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  farewellBtnDisabled: {
    backgroundColor: '#E6DDD0',
    borderWidth: 1,
    borderColor: '#B6A48E',
  },
  farewellBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FBF6EC',
  },
  farewellBtnTextDisabled: {
    color: '#584533',
  },
});
