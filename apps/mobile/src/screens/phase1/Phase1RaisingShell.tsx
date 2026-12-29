// Phase 1 뭉실단 통일 수채·과슈 낮 키우기 통합 쉘(Phase1RaisingShell).
// - usePhase1Raising 실제 상태·액션·위젯 스냅샷(toRaisingWidgetSnapshot)에 100% 직결.
// - [M-1] tzOffsetMin · locale을 syncWidgetValue에 전달하고 useEffect 의존성을 안정화한다.
// - [H-2] onOpenPostcard / onKeepPostcard 시 lastReceipt를 명시적으로 초기화해 스테일 영수증을 차단한다.
// - [M-3] quiet(K3 위기/애도 가드)를 전 하위 뷰(Maru · Sheet · Outing · Growth)에 일관 전파한다.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getLocale, t, type Locale } from '../../i18n';
import {
  toRaisingWidgetSnapshot,
  usePhase1Raising,
  type BojagiPropId,
  type GentleCareId,
  type GrowthBranchId,
  type MungsilVisitorId,
  type OutingDestinationId,
  type OutingReturnReceipt,
  type Phase1RaisingStore,
  type RefreshmentId,
} from '../../raising';
import { syncWidgetValue } from '../../widget/sync';
import { BojagiOutingView, OutingReturnPostcardView } from './BojagiOutingView';
import { GrowthBranchesView } from './GrowthBranchesView';
import { MaruHomeView } from './MaruHomeView';
import { RefreshmentCareSheet } from './RefreshmentCareSheet';
import { PHASE1_PALETTE } from './phase1Assets';
import {
  localizeActionReaction,
  localizeCastName,
  localizeVisitorReaction,
} from './phase1LocaleText';

export type Phase1ViewMode = 'maru' | 'sheet' | 'outing' | 'postcard' | 'growth';

export interface Phase1PostcardNavState {
  readonly view: Phase1ViewMode;
  readonly postcardDest: OutingDestinationId;
  readonly lastReceipt: OutingReturnReceipt | null;
}

/** [H-2] 아카이브 엽서 열기 및 간직 시 스테일 lastReceipt를 반드시 초기화하는 순수 전이 함수 */
export function openArchivePostcardTransition(destId: OutingDestinationId): Phase1PostcardNavState {
  return {
    view: 'postcard',
    postcardDest: destId,
    lastReceipt: null,
  };
}

export function keepPostcardTransition(currentDest: OutingDestinationId): Phase1PostcardNavState {
  return {
    view: 'maru',
    postcardDest: currentDest,
    lastReceipt: null,
  };
}

export interface Phase1RaisingShellProps {
  readonly store?: Phase1RaisingStore;
  readonly initialView?: Phase1ViewMode;
  readonly initialDestination?: OutingDestinationId;
  readonly initialNowMs?: number;
  readonly quiet?: boolean;
  readonly mongName?: string;
  readonly tzOffsetMin?: number;
  readonly locale?: Locale;
  readonly onBackToClassic?: () => void;
}

export function Phase1RaisingShell({
  store,
  initialView = 'maru',
  initialDestination = 'gyeongju',
  initialNowMs,
  quiet = false,
  mongName,
  tzOffsetMin,
  locale,
  onBackToClassic,
}: Phase1RaisingShellProps) {
  const [view, setView] = useState<Phase1ViewMode>(initialView);
  const [liveNowMs, setLiveNowMs] = useState<number>(() => initialNowMs ?? Date.now());
  const [reactionLine, setReactionLine] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<OutingReturnReceipt | null>(null);
  const [postcardDest, setPostcardDest] = useState<OutingDestinationId>(initialDestination);

  const activeLocale: Locale = locale ?? getLocale();
  const resolvedTzOffsetMin =
    tzOffsetMin !== undefined && Number.isFinite(tzOffsetMin)
      ? Math.round(tzOffsetMin)
      : -(new Date(liveNowMs).getTimezoneOffset());

  useEffect(() => {
    if (initialNowMs !== undefined) return;
    const id = setInterval(() => setLiveNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [initialNowMs]);

  const raising = usePhase1Raising({
    store,
    nowMs: liveNowMs,
    quiet,
    tzOffsetMin: resolvedTzOffsetMin,
  });

  // [M-1] toRaisingWidgetSnapshot -> syncWidgetValue 실제 위젯 동기화(clock.tzOffsetMin · locale · 안정 의존성)
  useEffect(() => {
    const snap = toRaisingWidgetSnapshot(raising.state, {
      size: '4x2',
      nowMs: liveNowMs,
      tzOffsetMin: resolvedTzOffsetMin,
      quiet,
    });
    syncWidgetValue(
      {
        name: mongName ? { text: mongName, at: liveNowMs } : null,
        clock: { tzOffsetMin: resolvedTzOffsetMin },
      },
      {
        nowMs: liveNowMs,
        mourn: snap.quiet,
        locale: activeLocale,
        inkMoodId: snap.stageA.inkMoodId,
        forcePostcardReady: snap.stageA.morningPostcardReady,
      },
    );
  }, [raising.state, quiet, liveNowMs, mongName, resolvedTzOffsetMin, activeLocale]);

  const actionNow = (): number => initialNowMs ?? Date.now();

  const handleServeRefreshment = (id: RefreshmentId) => {
    const tr = raising.serveRefreshment(id, actionNow());
    if (tr.effect.type === 'actionApplied' && tr.effect.ok && tr.effect.result) {
      const visitor = quiet ? null : (raising.dayVisits.visitors[0] ?? null);
      if (visitor) {
        setReactionLine(
          t('phase1.sheet.friendEcho', {
            name: localizeCastName(visitor.friendId, activeLocale),
            line: localizeVisitorReaction(visitor.friendId, id, activeLocale),
          }),
        );
      } else {
        setReactionLine(localizeActionReaction(id, activeLocale));
      }
    }
  };

  const handleGentleCare = (id: GentleCareId) => {
    const tr = raising.gentleCare(id, actionNow());
    if (tr.effect.type === 'actionApplied' && tr.effect.ok && tr.effect.result) {
      setReactionLine(localizeActionReaction(id, activeLocale));
    }
  };

  const handleGreetVisitor = (friendId: MungsilVisitorId) => {
    if (quiet) return;
    const tr = raising.greetVisitor(friendId, actionNow());
    const friendName = localizeCastName(friendId, activeLocale);
    if (tr.effect.type === 'visitorGreeted' && tr.effect.result) {
      setReactionLine(t('phase1.maru.helloDone', { name: friendName }));
    }
  };

  const handleDepartOuting = (
    snackId: RefreshmentId,
    propId: BojagiPropId,
    destinationId: OutingDestinationId,
  ) => {
    const tr = raising.departOuting(snackId, propId, actionNow(), destinationId);
    if (tr.effect.type === 'outingDeparted' && tr.effect.ok) {
      setPostcardDest(destinationId);
    }
  };

  const handleClaimOuting = () => {
    const tr = raising.claimOuting(actionNow());
    if (tr.effect.type === 'outingClaimed' && tr.effect.result.ok) {
      setLastReceipt(tr.effect.result.receipt);
      setPostcardDest(tr.effect.result.receipt.destinationId);
      setView('postcard');
    }
  };

  const handleOpenPostcard = (destId: OutingDestinationId) => {
    const next = openArchivePostcardTransition(destId);
    setLastReceipt(next.lastReceipt);
    setPostcardDest(next.postcardDest);
    setView(next.view);
  };

  const handleKeepPostcard = () => {
    const next = keepPostcardTransition(postcardDest);
    setLastReceipt(next.lastReceipt);
    setView(next.view);
  };

  const handleSwitchBranch = (branchId: GrowthBranchId) => {
    if (quiet) return;
    raising.switchSeasonalBranch(branchId, actionNow());
  };

  return (
    <View style={styles.root} testID="phase1-raising-shell">
      {(view === 'maru' || view === 'sheet') && (
        <View style={styles.fill}>
          <MaruHomeView
            growth={raising.growth}
            teaAroma={raising.state.care.teaAroma}
            heartWarmth={raising.state.care.heartWarmth}
            dayVisits={raising.dayVisits}
            outingStatus={raising.outingStatus}
            activeReactionLine={reactionLine}
            quiet={quiet}
            overlayOpen={view === 'sheet'}
            locale={activeLocale}
            onOpenRefreshment={() => setView('sheet')}
            onOpenCare={() => setView('sheet')}
            onOpenOuting={() => setView('outing')}
            onOpenGrowth={() => setView('growth')}
            onGreetVisitor={handleGreetVisitor}
            onBackToClassic={onBackToClassic}
          />
          {view === 'sheet' && (
            <RefreshmentCareSheet
              teaAroma={raising.state.care.teaAroma}
              heartWarmth={raising.state.care.heartWarmth}
              recentRefreshmentId={raising.state.care.recentRefreshmentId}
              dayVisits={raising.dayVisits}
              reactionLine={reactionLine}
              quiet={quiet}
              locale={activeLocale}
              onServeRefreshment={handleServeRefreshment}
              onGentleCare={handleGentleCare}
              onClose={() => setView('maru')}
            />
          )}
        </View>
      )}

      {view === 'outing' && (
        <BojagiOutingView
          outingStatus={raising.outingStatus}
          outingArchive={raising.state.outingArchive}
          initialDestination={postcardDest}
          quiet={quiet}
          locale={activeLocale}
          onDepartOuting={handleDepartOuting}
          onClaimOuting={handleClaimOuting}
          onOpenPostcard={handleOpenPostcard}
          onBackToMaru={() => setView('maru')}
        />
      )}

      {view === 'postcard' && (
        <OutingReturnPostcardView
          receipt={lastReceipt}
          fallbackDestinationId={postcardDest}
          locale={activeLocale}
          onKeepPostcard={handleKeepPostcard}
        />
      )}

      {view === 'growth' && (
        <GrowthBranchesView
          growth={raising.growth}
          friendVisits={raising.state.friendVisits}
          outingArchive={raising.state.outingArchive}
          quiet={quiet}
          locale={activeLocale}
          onSwitchSeasonalBranch={handleSwitchBranch}
          onGreetVisitor={handleGreetVisitor}
          onBackToMaru={() => setView('maru')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PHASE1_PALETTE.hanji,
  },
  fill: {
    flex: 1,
  },
});
