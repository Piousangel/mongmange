// Phase 7 React Hook bridging pure livingMotion physics engine with React Native Animated lifecycle.
// - Guarantees zero memory leaks on unmount (clears every timer & registered stop handle).
// - Enforces single-trigger audio/haptic sync with Phase 5 RitualChoreographer (dynamically synced on prop updates).
// - Supports K3 109 0ms immediate halt (haltForCrisis) clearing particles, trails, timers, and animations.
// - Uses only useState + useEffect so both React Fiber and lightweight hook harnesses stay 100% compatible.
import { useEffect, useState } from 'react';
import {
  computeBojagiFoldPhysics,
  computeSealStampPhysics,
  createLivingMotionController,
  type BojagiFoldPhase,
  type BojagiFoldPhysics,
  type InkGrindStrokePhysics,
  type LivingInteractionKind,
  type LivingMotionController,
  type PetBounds,
  type PetPhysicsResponse,
  type SealStampPhysics,
} from './livingMotion';
import type { RitualChoreographer } from './ritualChoreography';

export interface UseLivingMotionOptions {
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly choreographer?: RitualChoreographer;
}

export interface LivingMotionHookApi {
  readonly petResponse: PetPhysicsResponse | null;
  readonly petPulseKey: number;
  readonly inkResponse: InkGrindStrokePhysics | null;
  readonly inkPulseKey: number;
  readonly bojagiResponse: BojagiFoldPhysics | null;
  readonly bojagiPulseKey: number;
  readonly sealResponse: SealStampPhysics | null;
  readonly sealPulseKey: number;
  readonly crisisHalted: boolean;
  readonly triggerPet: (
    touchX: number,
    touchY: number,
    bounds: PetBounds,
    syncChoreographer?: boolean,
  ) => PetPhysicsResponse | null;
  readonly triggerInkGrind: (
    velocity: number,
    strokeIndex: number,
    syncChoreographer?: boolean,
  ) => InkGrindStrokePhysics | null;
  readonly triggerBojagiPhase: (
    phase: BojagiFoldPhase,
    itemCount: number,
    syncChoreographer?: boolean,
  ) => BojagiFoldPhysics | null;
  readonly triggerSealStamp: (
    sealId: string,
    pageItemCount?: number,
  ) => SealStampPhysics | null;
  readonly haltForCrisis: () => void;
  readonly clearAllVisuals: () => void;
}

export function useLivingMotion({
  reduceMotion = false,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  choreographer,
}: UseLivingMotionOptions = {}): LivingMotionHookApi {
  const [box] = useState<{
    readonly controller: LivingMotionController;
    seed: number;
  }>(() => ({
    controller: createLivingMotionController({
      choreographer: choreographer ?? null,
    }),
    seed: 1,
  }));

  // Keep latest choreographer reference synced dynamically across prop updates
  box.controller.setChoreographer(choreographer ?? null);

  const [petResponse, setPetResponse] = useState<PetPhysicsResponse | null>(null);
  const [petPulseKey, setPetPulseKey] = useState(0);
  const [inkResponse, setInkResponse] = useState<InkGrindStrokePhysics | null>(null);
  const [inkPulseKey, setInkPulseKey] = useState(0);
  const [bojagiResponse, setBojagiResponse] = useState<BojagiFoldPhysics | null>(null);
  const [bojagiPulseKey, setBojagiPulseKey] = useState(0);
  const [sealResponse, setSealResponse] = useState<SealStampPhysics | null>(null);
  const [sealPulseKey, setSealPulseKey] = useState(0);
  const [crisisHalted, setCrisisHalted] = useState(false);

  // Stop all active handles & timers cleanly on unmount
  useEffect(() => {
    const ctrl = box.controller;
    return () => {
      ctrl.dispose();
    };
  }, [box]);

  // Quiet mode immediately clears lingering particles/trails
  useEffect(() => {
    if (!quiet) return () => undefined;
    box.controller.stopAll();
    setPetResponse(null);
    setInkResponse(null);
    return () => undefined;
  }, [box, quiet]);

  const triggerPet = (
    touchX: number,
    touchY: number,
    bounds: PetBounds,
    syncChoreographer = true,
  ): PetPhysicsResponse | null => {
    if (quiet || crisisHalted) return null;
    const gate = box.controller.triggerInteraction('maru_pet', {
      reduceMotion,
      quietMode: false,
      audioEnabled,
      hapticsEnabled,
      syncChoreographer,
    });
    if (!gate.accepted) return null;
    box.seed += 1;
    const resp = box.controller.recordPet(touchX, touchY, bounds, reduceMotion, box.seed);
    setPetResponse(resp);
    setPetPulseKey((k) => k + 1);
    return resp;
  };

  const triggerInkGrind = (
    velocity: number,
    strokeIndex: number,
    syncChoreographer = false,
  ): InkGrindStrokePhysics | null => {
    if (quiet || crisisHalted) return null;
    const gate = box.controller.triggerInteraction('ink_grind', {
      reduceMotion,
      quietMode: false,
      audioEnabled,
      hapticsEnabled,
      syncChoreographer,
    });
    if (!gate.accepted) return null;
    const resp = box.controller.recordInkGrind(velocity, strokeIndex, reduceMotion);
    setInkResponse(resp);
    setInkPulseKey((k) => k + 1);
    return resp;
  };

  const triggerBojagiPhase = (
    phase: BojagiFoldPhase,
    itemCount: number,
    syncChoreographer = false,
  ): BojagiFoldPhysics | null => {
    if (quiet || crisisHalted) return null;
    const interactionKind: LivingInteractionKind =
      phase === 'refreshment_offer'
        ? 'tea_pour'
        : phase === 'packing'
          ? 'bojagi_pack'
          : 'bojagi_tie';
    const gate = box.controller.triggerInteraction(interactionKind, {
      reduceMotion,
      quietMode: false,
      audioEnabled,
      hapticsEnabled,
      syncChoreographer,
    });
    if (!gate.accepted) return null;
    const resp = computeBojagiFoldPhysics(phase, itemCount, reduceMotion);
    setBojagiResponse(resp);
    setBojagiPulseKey((k) => k + 1);
    return resp;
  };

  const triggerSealStamp = (
    sealId: string,
    pageItemCount = 6,
  ): SealStampPhysics | null => {
    if (quiet || crisisHalted) return null;
    const gate = box.controller.triggerInteraction('seal_stamp', {
      reduceMotion,
      quietMode: false,
      audioEnabled,
      hapticsEnabled,
      syncChoreographer: false,
    });
    if (!gate.accepted) return null;
    const resp = computeSealStampPhysics(sealId, reduceMotion, pageItemCount);
    setSealResponse(resp);
    setSealPulseKey((k) => k + 1);
    return resp;
  };

  const haltForCrisis = () => {
    setCrisisHalted(true);
    box.controller.onCrisisGuardTriggered();
    setPetResponse(null);
    setInkResponse(null);
    setBojagiResponse(null);
    setSealResponse(null);
  };

  const clearAllVisuals = () => {
    box.controller.stopAll();
    setPetResponse(null);
    setInkResponse(null);
    setBojagiResponse(null);
    setSealResponse(null);
  };

  return {
    petResponse,
    petPulseKey,
    inkResponse,
    inkPulseKey,
    bojagiResponse,
    bojagiPulseKey,
    sealResponse,
    sealPulseKey,
    crisisHalted,
    triggerPet,
    triggerInkGrind,
    triggerBojagiPhase,
    triggerSealStamp,
    haltForCrisis,
    clearAllVisuals,
  };
}
