// Phase 1 뭉실단 통일 수채·과슈 낮 키우기 통합 쉘(Phase1RaisingShell).
// - usePhase1Raising 실제 상태·액션·위젯 스냅샷(toRaisingWidgetSnapshot)에 100% 직결.
// - K3/애도 quiet 가드 및 R11 무추적 홈 위젯 동기화(syncWidgetValue) 100% 보존.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import {
  MUNGSIL_CAST,
  getFriendVisitContent,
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

export type Phase1ViewMode = 'maru' | 'sheet' | 'outing' | 'postcard' | 'growth';

export interface Phase1RaisingShellProps {
  readonly store?: Phase1RaisingStore;
  readonly initialView?: Phase1ViewMode;
  readonly initialDestination?: OutingDestinationId;
  readonly initialNowMs?: number;
  readonly quiet?: boolean;
  readonly mongName?: string;
  readonly onBackToClassic?: () => void;
}

export function Phase1RaisingShell({
  store,
  initialView = 'maru',
  initialDestination = 'gyeongju',
  initialNowMs,
  quiet = false,
  mongName,
  onBackToClassic,
}: Phase1RaisingShellProps) {
  const [view, setView] = useState<Phase1ViewMode>(initialView);
  const [liveNowMs, setLiveNowMs] = useState<number>(() => initialNowMs ?? Date.now());
  const [reactionLine, setReactionLine] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<OutingReturnReceipt | null>(null);
  const [postcardDest, setPostcardDest] = useState<OutingDestinationId>(initialDestination);

  useEffect(() => {
    if (initialNowMs !== undefined) return;
    const id = setInterval(() => setLiveNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [initialNowMs]);

  const raising = usePhase1Raising({
    store,
    nowMs: liveNowMs,
    quiet,
  });

  // toRaisingWidgetSnapshot -> stageAWidget.ts -> syncWidgetValue 실제 위젯 동기화(R11 · K3 quiet 준수)
  useEffect(() => {
    const snap = raising.getWidgetSnapshot('4x2', quiet, liveNowMs);
    syncWidgetValue(
      mongName ? { name: { text: mongName, at: liveNowMs } } : null,
      {
        nowMs: liveNowMs,
        mourn: snap.quiet,
        inkMoodId: snap.stageA.inkMoodId,
        forcePostcardReady: snap.stageA.morningPostcardReady,
      },
    );
  }, [raising, quiet, liveNowMs, mongName]);

  const actionNow = (): number => initialNowMs ?? Date.now();

  const handleServeRefreshment = (id: RefreshmentId) => {
    const tr = raising.serveRefreshment(id, actionNow());
    if (tr.effect.type === 'actionApplied' && tr.effect.ok && tr.effect.result) {
      const visitor = quiet ? null : (raising.dayVisits.visitors[0] ?? null);
      if (visitor) {
        const friendReaction = getFriendVisitContent(visitor.friendId).refreshmentReactions[id];
        setReactionLine(
          t('phase1.sheet.friendEcho', {
            name: visitor.name,
            line: friendReaction,
          }),
        );
      } else {
        setReactionLine(tr.effect.result.reactionLine);
      }
    }
  };

  const handleGentleCare = (id: GentleCareId) => {
    const tr = raising.gentleCare(id, actionNow());
    if (tr.effect.type === 'actionApplied' && tr.effect.ok && tr.effect.result) {
      setReactionLine(tr.effect.result.reactionLine);
    }
  };

  const handleGreetVisitor = (friendId: MungsilVisitorId) => {
    const tr = raising.greetVisitor(friendId, actionNow());
    const friendName = MUNGSIL_CAST[friendId].name;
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

  const handleSwitchBranch = (branchId: GrowthBranchId) => {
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
          onDepartOuting={handleDepartOuting}
          onClaimOuting={handleClaimOuting}
          onOpenPostcard={(destId) => {
            setPostcardDest(destId);
            setView('postcard');
          }}
          onBackToMaru={() => setView('maru')}
        />
      )}

      {view === 'postcard' && (
        <OutingReturnPostcardView
          receipt={lastReceipt}
          fallbackDestinationId={postcardDest}
          onKeepPostcard={() => setView('maru')}
        />
      )}

      {view === 'growth' && (
        <GrowthBranchesView
          growth={raising.growth}
          friendVisits={raising.state.friendVisits}
          outingArchive={raising.state.outingArchive}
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
