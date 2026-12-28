// Stage A 통합 3탭 쉘 (서실 · 낮 치유 · 화첩 + 원탭 밤 소리 믹서).
// - 불변 IA: 하단 3탭 고정 [ 서실 | 낮 치유 | 화첩 ], 낮 치유 3서브탭 [ 먹 갈기 | 걱정 흘려보내기 | 4-7-8 숨결 ],
//   화첩 3서브탭 [ 아침 엽서 | 명소 여정 | 30일 장권 ].
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BIBLE_PALETTE,
  type ArtStyleId,
  type InkMoodId,
  type PostcardId,
  type PropSlot,
} from '../../data/worldBible';
import { triggerHaptic } from '../../feedback/haptics';
import { t } from '../../i18n';
import { KText, SANS } from '../../ui/type';
import { DreamAlbumStageAScreen, type AlbumSubTab } from './DreamAlbumStageAScreen';
import { InkRitualScreen } from './InkRitualScreen';
import { NightAsmrMixerScreen } from './NightAsmrMixerScreen';
import { LivingStudyCanvas, type PlacedPropsState } from './StudyStageAView';
import { Breathe478Card, WorryDissolveModal } from './WorryDissolveModal';

export type StageATab = 'study' | 'heal' | 'album' | 'night';
export type HealSubTab = 'ink' | 'worry' | 'breathe';

export interface StageAShellProps {
  readonly initialTab?: StageATab;
  readonly initialHealSub?: HealSubTab;
  readonly initialAlbumSub?: AlbumSubTab;
  readonly initialShowK3?: boolean;
  readonly initialLetterOpen?: 'd07' | 'd14' | null;
  readonly initialCardId?: PostcardId;
  readonly initialArtStyle?: ArtStyleId;
  readonly initialDrawerOpen?: boolean;
  /** 결정론적 시각 주입(기본 2026-12-29 14:30 KST 겨울 낮) */
  readonly initialNowMs?: number;
}

const DEFAULT_DEMO_NOW_MS = Date.UTC(2026, 11, 29, 5, 30, 0); // 14:30 KST (겨울 동지 낮)

export function StageAShell({
  initialTab = 'study',
  initialHealSub = 'ink',
  initialAlbumSub = 'postcards',
  initialShowK3 = false,
  initialLetterOpen = null,
  initialCardId = 'card_09',
  initialArtStyle = 'gold_leaf',
  initialDrawerOpen = false,
  initialNowMs = DEFAULT_DEMO_NOW_MS,
}: StageAShellProps) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<StageATab>(initialTab);
  const [healSub, setHealSub] = useState<HealSubTab>(initialHealSub);
  const [albumSub, setAlbumSub] = useState<AlbumSubTab>(initialAlbumSub);
  const [activeMood, setActiveMood] = useState<InkMoodId>('celadon');
  const [selectedCityId, setSelectedCityId] = useState<string>('seoul');
  const [nightCount, setNightCount] = useState<number>(7);
  const [placedProps, setPlacedProps] = useState<PlacedPropsState>({
    slotA: 'prop-celadon-cup',
    slotB: 'prop-lantern',
    slotC: 'prop-inkstone',
  });

  const handleChangeProp = (slot: PropSlot, propId: string) => {
    setPlacedProps((prev) => ({ ...prev, [slot]: propId }));
  };

  if (tab === 'night') {
    return (
      <NightAsmrMixerScreen
        nightCount={nightCount}
        onBackToDay={() => setTab('study')}
      />
    );
  }

  const healSubTabs: readonly {
    id: HealSubTab;
    labelKey: 'stageA.heal.sub.ink' | 'stageA.heal.sub.worry' | 'stageA.heal.sub.breathe';
  }[] = [
    { id: 'ink', labelKey: 'stageA.heal.sub.ink' },
    { id: 'worry', labelKey: 'stageA.heal.sub.worry' },
    { id: 'breathe', labelKey: 'stageA.heal.sub.breathe' },
  ];

  const mainTabs: readonly {
    id: 'study' | 'heal' | 'album';
    labelKey: 'stageA.tab.study' | 'stageA.tab.heal' | 'stageA.tab.album';
  }[] = [
    { id: 'study', labelKey: 'stageA.tab.study' },
    { id: 'heal', labelKey: 'stageA.tab.heal' },
    { id: 'album', labelKey: 'stageA.tab.album' },
  ];

  return (
    <View style={styles.root} testID="stage-a-shell">
      <View style={styles.body}>
        {tab === 'study' && (
          <LivingStudyCanvas
            nowMs={initialNowMs}
            nightCount={nightCount}
            activeMood={activeMood}
            selectedCityId={selectedCityId}
            placedProps={placedProps}
            initialDrawerOpen={initialDrawerOpen}
            onSelectCity={setSelectedCityId}
            onChangeProp={handleChangeProp}
            onOpenInkRitual={() => {
              setHealSub('ink');
              setTab('heal');
            }}
            onOpenNightAsmr={() => setTab('night')}
          />
        )}

        {tab === 'heal' && (
          <View style={[styles.healWrap, { paddingTop: Math.max(insets.top + 8, 14) }]}>
            {/* 낮 치유 3서브탭 */}
            <View style={styles.healSubBar} testID="heal-subtab-bar">
              {healSubTabs.map((item) => {
                const active = healSub === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      triggerHaptic('pet');
                      setHealSub(item.id);
                    }}
                    style={styles.healSubBtn}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={t(item.labelKey)}
                    testID={`heal-subtab-${item.id}`}
                  >
                    <KText style={[styles.healSubText, active && styles.healSubTextActive]}>
                      {t(item.labelKey)}
                    </KText>
                    <View style={[styles.healSubLine, active && styles.healSubLineActive]} />
                  </Pressable>
                );
              })}
            </View>

            {healSub === 'ink' && (
              <InkRitualScreen
                activeMood={activeMood}
                onSelectMood={setActiveMood}
                onDevelopPostcard={(mood) => {
                  setActiveMood(mood);
                  setNightCount((n) => Math.min(14, n + 1));
                  setAlbumSub('postcards');
                  setTab('album');
                }}
              />
            )}

            {healSub === 'worry' && (
              <WorryDissolveModal
                activeMood={activeMood}
                initialShowK3={initialShowK3}
                onReturnStudy={() => setTab('study')}
              />
            )}

            {healSub === 'breathe' && (
              <ScrollView
                style={styles.breatheScroll}
                contentContainerStyle={styles.breatheScrollContent}
                showsVerticalScrollIndicator={false}
              >
                <Breathe478Card activeMood={activeMood} />
              </ScrollView>
            )}
          </View>
        )}

        {tab === 'album' && (
          <View style={[styles.albumWrap, { paddingTop: Math.max(insets.top + 8, 14) }]}>
            <DreamAlbumStageAScreen
              nowMs={initialNowMs}
              activeMood={activeMood}
              initialSubTab={albumSub}
              initialCardId={initialCardId}
              initialArtStyle={initialArtStyle}
              initialLetterOpen={initialLetterOpen}
            />
          </View>
        )}
      </View>

      {/* 하단 3탭 통합 내비게이션 바 [ 서실 | 낮 치유 | 화첩 ] */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom + 8, 12) },
        ]}
        testID="stage-a-bottom-tabs"
      >
        {mainTabs.map((item) => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                triggerHaptic('pet');
                setTab(item.id);
              }}
              style={styles.tabBtn}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t(item.labelKey)}
              testID={`stage-a-tab-${item.id}`}
            >
              <View style={[styles.tabIndicator, active && styles.tabIndicatorActive]} />
              <KText style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {t(item.labelKey)}
              </KText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  body: {
    flex: 1,
  },
  healWrap: {
    flex: 1,
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  albumWrap: {
    flex: 1,
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  healSubBar: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(110, 75, 46, 0.14)',
  },
  healSubBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  healSubText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '500',
    color: '#6A6056',
  },
  healSubTextActive: {
    fontWeight: '700',
    color: BIBLE_PALETTE.ink,
  },
  healSubLine: {
    width: 44,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'transparent',
  },
  healSubLineActive: {
    backgroundColor: BIBLE_PALETTE.seal,
  },
  breatheScroll: {
    flex: 1,
  },
  breatheScrollContent: {
    padding: 18,
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#FCF9F2',
    borderTopWidth: 1,
    borderTopColor: 'rgba(110, 75, 46, 0.16)',
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  tabBtn: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  tabIndicator: {
    width: 24,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  tabIndicatorActive: {
    backgroundColor: BIBLE_PALETTE.seal,
  },
  tabLabel: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '500',
    color: '#6A6056',
  },
  tabLabelActive: {
    fontWeight: '700',
    color: BIBLE_PALETTE.ink,
  },
});
