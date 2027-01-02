// M-S6 Share Pod — 1-Tap "오늘의 몽망이 엽서" Viral Share Card Component
// - Toggles seamlessly between 9:16 Instagram Story and 4:5 Feed proportions.
// - Displays today's Hanok weather, memory stamp, Mongmang's quote, and date stamp seal.
// - 1-tap RN Share.share bridge with 0-crash offline/unsupported fallback and 0 PII.

import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  V5_SHARE_POSTCARD_COPY,
  formatPostcardRatioA11y,
  formatPostcardSpeakerLabel,
  formatPostcardStampDay,
  formatPostcardWeatherPill,
} from '../../i18n/v5Phase5Copy';
import {
  HANOK_POSTCARD_TOKENS,
  POSTCARD_ASPECT_SPECS,
  POSTCARD_FRIEND_LABELS_KO,
  buildTodayPostcardSharePayload,
  resolvePostcardPreviewFrame,
  shareTodayMongmangPostcard,
  type PostcardAspectRatio,
  type SharePostcardBridgeDeps,
  type SharePostcardOutcome,
  type TodayMongmangPostcardData,
} from './sharePostcardBridge';

export interface TodayMongmangShareCardProps {
  readonly data: TodayMongmangPostcardData;
  readonly aspectRatio?: PostcardAspectRatio;
  readonly onAspectRatioChange?: (next: PostcardAspectRatio) => void;
  readonly onShareResult?: (outcome: SharePostcardOutcome) => void;
  readonly shareBridgeDeps?: SharePostcardBridgeDeps;
  readonly testID?: string;
}

export function TodayMongmangShareCard({
  data,
  aspectRatio: controlledAspect,
  onAspectRatioChange,
  onShareResult,
  shareBridgeDeps,
  testID = 'today-mongmang-share-card',
}: TodayMongmangShareCardProps) {
  const [internalAspect, setInternalAspect] = useState<PostcardAspectRatio>(
    controlledAspect ?? data.aspectRatio ?? 'story_9_16',
  );
  const [sharing, setSharing] = useState(false);
  const [statusMessageKo, setStatusMessageKo] = useState<string | null>(null);

  const activeAspect: PostcardAspectRatio = controlledAspect ?? internalAspect;
  const frameSpec = useMemo(() => resolvePostcardPreviewFrame(activeAspect), [activeAspect]);

  const payload = useMemo(
    () =>
      buildTodayPostcardSharePayload({
        ...data,
        aspectRatio: activeAspect,
      }),
    [data, activeAspect],
  );

  const friendLabelKo = POSTCARD_FRIEND_LABELS_KO[data.companionId ?? 'mongmangi'];

  const handleSelectAspect = useCallback(
    (next: PostcardAspectRatio) => {
      if (controlledAspect === undefined) {
        setInternalAspect(next);
      }
      onAspectRatioChange?.(next);
    },
    [controlledAspect, onAspectRatioChange],
  );

  const handleOneTapShare = useCallback(async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const outcome = await shareTodayMongmangPostcard(
        {
          ...data,
          aspectRatio: activeAspect,
        },
        shareBridgeDeps,
      );
      setStatusMessageKo(outcome.fallbackMessageKo);
      onShareResult?.(outcome);
    } finally {
      setSharing(false);
    }
  }, [activeAspect, data, onShareResult, shareBridgeDeps, sharing]);

  return (
    <View testID={testID} style={styles.wrapper}>
      {/* 9:16 Story / 4:5 Feed aspect ratio switcher */}
      <View style={styles.ratioRow} testID={`${testID}-ratio-bar`}>
        {(['story_9_16', 'feed_4_5'] as const).map((ratioId) => {
          const spec = POSTCARD_ASPECT_SPECS[ratioId];
          const selected = activeAspect === ratioId;
          return (
            <Pressable
              key={ratioId}
              testID={`${testID}-ratio-${ratioId}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={formatPostcardRatioA11y(spec.labelKo)}
              onPress={() => handleSelectAspect(ratioId)}
              style={[styles.ratioChip, selected && styles.ratioChipActive]}
            >
              <Text style={[styles.ratioChipText, selected && styles.ratioChipTextActive]}>
                {spec.labelKo}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Postcard Hanji Canvas */}
      <View
        testID={`${testID}-canvas`}
        style={[
          styles.postcardCanvas,
          {
            width: frameSpec.previewWidth,
            height: frameSpec.previewHeight,
            aspectRatio: frameSpec.aspectRatio,
          },
        ]}
      >
        <View style={styles.innerBorder}>
          {/* Header: title & today's Hanok weather */}
          <View style={styles.topMetaRow}>
            <Text style={styles.cardBrandTitle}>{V5_SHARE_POSTCARD_COPY.cardBrandTitle}</Text>
            <View style={styles.weatherPill} testID={`${testID}-weather-pill`}>
              <Text style={styles.weatherPillText}>
                {formatPostcardWeatherPill(payload.weatherLabelKo)}
              </Text>
            </View>
          </View>

          {/* Memory Stamp Plaque */}
          <View style={styles.stampBanner} testID={`${testID}-memory-stamp`}>
            <Text style={styles.stampLabel}>{V5_SHARE_POSTCARD_COPY.stampLabel}</Text>
            <Text style={styles.stampTitle}>{payload.memoryStampTitleKo}</Text>
            {typeof data.memoryStampDay === 'number' && data.memoryStampDay > 0 ? (
              <Text style={styles.stampDay}>
                {formatPostcardStampDay(data.memoryStampDay)}
              </Text>
            ) : null}
          </View>

          {/* Mongmang's Daily Quote */}
          <View style={styles.quoteBlock} testID={`${testID}-quote`}>
            <Text style={styles.speakerLabel}>
              {formatPostcardSpeakerLabel(friendLabelKo)}
            </Text>
            <Text style={styles.quoteText}>{`"${payload.sanitizedQuoteKo}"`}</Text>
          </View>

          {/* Footer: Zone & Red Persimmon Date Seal */}
          <View style={styles.footerRow}>
            <View>
              <Text style={styles.zoneFootnote}>{payload.sanitizedZoneKo}</Text>
              <Text style={styles.dateReadableText}>{payload.dateReadableKo}</Text>
            </View>
            <View style={styles.dateSealBox} testID={`${testID}-date-seal`}>
              <Text style={styles.dateSealLabel}>{V5_SHARE_POSTCARD_COPY.dateSealLabel}</Text>
              <Text style={styles.dateSealValue}>{payload.dateSealText}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 1-Tap Share Action */}
      <Pressable
        testID={`${testID}-share-button`}
        accessibilityRole="button"
        accessibilityLabel={V5_SHARE_POSTCARD_COPY.shareButtonA11y}
        onPress={handleOneTapShare}
        disabled={sharing}
        style={[styles.shareButton, sharing && styles.shareButtonDisabled]}
      >
        <Text style={styles.shareButtonText}>
          {sharing
            ? V5_SHARE_POSTCARD_COPY.shareButtonBusy
            : V5_SHARE_POSTCARD_COPY.shareButtonIdle}
        </Text>
      </Pressable>

      {statusMessageKo ? (
        <Text testID={`${testID}-status`} style={styles.statusText}>
          {statusMessageKo}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  ratioRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ratioChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: HANOK_POSTCARD_TOKENS.hanjiPaper,
    borderWidth: 1,
    borderColor: HANOK_POSTCARD_TOKENS.inkSecondary,
  },
  ratioChipActive: {
    backgroundColor: HANOK_POSTCARD_TOKENS.hanokWoodDeep,
    borderColor: HANOK_POSTCARD_TOKENS.hanokWoodDeep,
  },
  ratioChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: HANOK_POSTCARD_TOKENS.inkPrimary,
  },
  ratioChipTextActive: {
    color: HANOK_POSTCARD_TOKENS.hanjiCard,
  },
  postcardCanvas: {
    backgroundColor: HANOK_POSTCARD_TOKENS.hanjiPaper,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    borderColor: HANOK_POSTCARD_TOKENS.hanokWoodDeep,
  },
  innerBorder: {
    flex: 1,
    backgroundColor: HANOK_POSTCARD_TOKENS.hanjiCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HANOK_POSTCARD_TOKENS.lanternGold,
    padding: 14,
    justifyContent: 'space-between',
  },
  topMetaRow: {
    gap: 6,
  },
  cardBrandTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: HANOK_POSTCARD_TOKENS.hanokWoodDeep,
  },
  weatherPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: HANOK_POSTCARD_TOKENS.hanjiPaper,
    borderWidth: 1,
    borderColor: HANOK_POSTCARD_TOKENS.pineAccent,
  },
  weatherPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: HANOK_POSTCARD_TOKENS.pineAccent,
  },
  stampBanner: {
    backgroundColor: HANOK_POSTCARD_TOKENS.hanjiPaper,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderLeftWidth: 3,
    borderLeftColor: HANOK_POSTCARD_TOKENS.persimmonWarm,
    gap: 2,
  },
  stampLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: HANOK_POSTCARD_TOKENS.persimmonWarm,
  },
  stampTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: HANOK_POSTCARD_TOKENS.inkPrimary,
  },
  stampDay: {
    fontSize: 11,
    color: HANOK_POSTCARD_TOKENS.inkSecondary,
  },
  quoteBlock: {
    paddingVertical: 8,
    gap: 6,
  },
  speakerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: HANOK_POSTCARD_TOKENS.inkSecondary,
  },
  quoteText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    color: HANOK_POSTCARD_TOKENS.inkPrimary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: HANOK_POSTCARD_TOKENS.hanjiPaper,
  },
  zoneFootnote: {
    fontSize: 12,
    fontWeight: '700',
    color: HANOK_POSTCARD_TOKENS.hanokWoodDeep,
  },
  dateReadableText: {
    fontSize: 11,
    color: HANOK_POSTCARD_TOKENS.inkSecondary,
  },
  dateSealBox: {
    borderWidth: 1.5,
    borderColor: HANOK_POSTCARD_TOKENS.persimmonWarm,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  dateSealLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: HANOK_POSTCARD_TOKENS.persimmonWarm,
  },
  dateSealValue: {
    fontSize: 11,
    fontWeight: '700',
    color: HANOK_POSTCARD_TOKENS.persimmonWarm,
  },
  shareButton: {
    minWidth: 220,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: HANOK_POSTCARD_TOKENS.hanokWoodDeep,
    alignItems: 'center',
  },
  shareButtonDisabled: {
    opacity: 0.65,
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: HANOK_POSTCARD_TOKENS.hanjiCard,
  },
  statusText: {
    fontSize: 12,
    color: HANOK_POSTCARD_TOKENS.inkSecondary,
    textAlign: 'center',
  },
});
