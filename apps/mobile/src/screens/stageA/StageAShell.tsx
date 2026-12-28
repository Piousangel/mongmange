// Stage A 통합 3탭 쉘 (서실 · 낮 치유 · 화첩 + 원탭 밤 소리 믹서).
// - [H4] 실앱 GameApp 진입점과 정식 연동: 실시간 시계(Date.now()), 로컬 저장 상태(stageAStore),
//   실제 네이티브 Android/iOS 홈 위젯 동기화(syncWidgetValue)까지 전 흐름 연결.
// - 캡처/테스트용 initialNowMs가 주입되면 결정론적 시각으로 동작하고, 미주입 시 실시간 시계를 사용한다.
import { useEffect, useState } from 'react';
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
import { syncWidgetValue } from '../../widget/sync';
import { DreamAlbumStageAScreen, type AlbumSubTab } from './DreamAlbumStageAScreen';
import { InkRitualScreen } from './InkRitualScreen';
import { NightAsmrMixerScreen } from './NightAsmrMixerScreen';
import { LivingStudyCanvas } from './StudyStageAView';
import { Breathe478Card, WorryDissolveModal } from './WorryDissolveModal';
import { setStageACity, setStageAMood, setStageAProp, useStageAState } from './stageAStore';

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
  /** 결정론적 캡처/테스트용 시각 주입(미주입 시 실시간 시계 Date.now() 사용) */
  readonly initialNowMs?: number;
  /** 실앱 GameApp에서 전달받는 누적 밤 수(미주입 시 기본 7밤) */
  readonly initialNightCount?: number;
  /** 실앱 GameApp에서 전달받는 몽망이 이름(위젯 동기화용) */
  readonly mongName?: string;
  /** 실앱 기본 서실로 돌아가는 콜백(GameApp 통합 시 제공) */
  readonly onBackToClassic?: () => void;
}

export function StageAShell({
  initialTab = 'study',
  initialHealSub = 'ink',
  initialAlbumSub = 'postcards',
  initialShowK3 = false,
  initialLetterOpen = null,
  initialCardId = 'card_09',
  initialArtStyle = 'gold_leaf',
  initialDrawerOpen = false,
  initialNowMs,
  initialNightCount = 7,
  mongName,
  onBackToClassic,
}: StageAShellProps) {
  const insets = useSafeAreaInsets();
  const persisted = useStageAState();
  const [tab, setTab] = useState<StageATab>(initialTab);
  const [healSub, setHealSub] = useState<HealSubTab>(initialHealSub);
  const [albumSub, setAlbumSub] = useState<AlbumSubTab>(initialAlbumSub);
  const [letterOpen, setLetterOpen] = useState<'d07' | 'd14' | null>(initialLetterOpen);
  const [nightCount, setNightCount] = useState<number>(Math.max(1, initialNightCount));
  const [liveNowMs, setLiveNowMs] = useState<number>(() => initialNowMs ?? Date.now());

  // 실시간 시계(캡처/테스트 고정 시계가 없을 때만 1분마다 갱신)
  useEffect(() => {
    if (initialNowMs !== undefined) return;
    const id = setInterval(() => setLiveNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [initialNowMs]);

  // 실제 네이티브 Android/iOS 홈 위젯으로 현재 먹빛·절기·06:30 엽서 상태 동기화
  useEffect(() => {
    syncWidgetValue(
      mongName ? { name: { text: mongName, at: liveNowMs } } : null,
      {
        nowMs: liveNowMs,
        inkMoodId: persisted.activeMood,
      },
    );
  }, [liveNowMs, persisted.activeMood, mongName]);

  const handleSelectMood = (mood: InkMoodId) => {
    setStageAMood(mood);
  };

  const handleSelectCity = (cityId: string) => {
    setStageACity(cityId);
  };

  const handleChangeProp = (slot: PropSlot, propId: string) => {
    setStageAProp(slot, propId);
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
            nowMs={liveNowMs}
            nightCount={nightCount}
            activeMood={persisted.activeMood}
            selectedCityId={persisted.selectedCityId}
            placedProps={persisted.placedProps}
            initialDrawerOpen={initialDrawerOpen}
            onSelectCity={handleSelectCity}
            onChangeProp={handleChangeProp}
            onOpenInkRitual={() => {
              setHealSub('ink');
              setTab('heal');
            }}
            onOpenNightAsmr={() => setTab('night')}
            onOpenSecretLetter={() => {
              setLetterOpen('d07');
              setAlbumSub('scroll');
              setTab('album');
            }}
            onBackToClassic={onBackToClassic}
          />
        )}

        {tab === 'heal' && (
          <View style={[styles.healWrap, { paddingTop: Math.max(insets.top + 8, 14) }]}>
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
                activeMood={persisted.activeMood}
                onSelectMood={handleSelectMood}
                onDevelopPostcard={(mood) => {
                  handleSelectMood(mood);
                  setNightCount((n) => Math.min(14, n + 1));
                  setAlbumSub('postcards');
                  setTab('album');
                }}
              />
            )}

            {healSub === 'worry' && (
              <WorryDissolveModal
                activeMood={persisted.activeMood}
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
                <Breathe478Card activeMood={persisted.activeMood} />
              </ScrollView>
            )}
          </View>
        )}

        {tab === 'album' && (
          <View style={[styles.albumWrap, { paddingTop: Math.max(insets.top + 8, 14) }]}>
            <DreamAlbumStageAScreen
              nowMs={liveNowMs}
              activeMood={persisted.activeMood}
              nightCount={nightCount}
              initialSubTab={albumSub}
              initialCardId={initialCardId}
              initialArtStyle={initialArtStyle}
              initialLetterOpen={letterOpen}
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
