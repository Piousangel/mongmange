// Safe react-native-gesture-handler runtime adapter (H-07 · C2 P0 fix):
// - Uses real GestureDetector + Gesture.Pan().runOnJS(true) on iOS/Android/Web so JS callbacks never crash the UI Worklet runtime.
// - Falls back cleanly to a passthrough wrapper in headless Node Vitest without crashing.
import React, { type ComponentType, type ReactNode } from 'react';
import { optionalModule } from '../../lib/optionalModule';

export interface PanUpdateEventLike {
  readonly translationX: number;
  readonly translationY: number;
  readonly velocityX?: number;
  readonly velocityY?: number;
  readonly x?: number;
  readonly y?: number;
  readonly absoluteX?: number;
  readonly absoluteY?: number;
}

export interface SafePanGestureBuilder {
  readonly runOnJS?: (enabled: boolean) => SafePanGestureBuilder;
  readonly minDistance: (distance: number) => SafePanGestureBuilder;
  readonly activeOffsetX?: (offset: number | [number, number]) => SafePanGestureBuilder;
  readonly activeOffsetY?: (offset: number | [number, number]) => SafePanGestureBuilder;
  readonly failOffsetX?: (offset: number | [number, number]) => SafePanGestureBuilder;
  readonly failOffsetY?: (offset: number | [number, number]) => SafePanGestureBuilder;
  readonly onUpdate: (cb: (ev: PanUpdateEventLike) => void) => SafePanGestureBuilder;
  readonly onEnd: (cb: (ev: PanUpdateEventLike) => void) => SafePanGestureBuilder;
}

interface GestureHandlerModuleLike {
  readonly GestureDetector?: ComponentType<{
    readonly gesture: unknown;
    readonly children?: ReactNode;
  }>;
  readonly Gesture?: {
    readonly Pan?: () => SafePanGestureBuilder;
  };
}

const rawGh = optionalModule<GestureHandlerModuleLike>(() => require('react-native-gesture-handler'));

export const GESTURE_HANDLER_AVAILABLE: boolean = Boolean(
  rawGh && typeof rawGh.GestureDetector === 'function' && typeof rawGh.Gesture?.Pan === 'function',
);

function createNoopPanBuilder(): SafePanGestureBuilder {
  const noop: SafePanGestureBuilder = {
    runOnJS: () => noop,
    minDistance: () => noop,
    activeOffsetX: () => noop,
    activeOffsetY: () => noop,
    failOffsetX: () => noop,
    failOffsetY: () => noop,
    onUpdate: () => noop,
    onEnd: () => noop,
  };
  return noop;
}

export interface SafePanGestureHandlers {
  readonly minDistance?: number;
  readonly activeOffsetX?: number | [number, number];
  readonly activeOffsetY?: number | [number, number];
  readonly failOffsetX?: number | [number, number];
  readonly failOffsetY?: number | [number, number];
  readonly onUpdate?: (ev: PanUpdateEventLike) => void;
  readonly onEnd?: (ev: PanUpdateEventLike) => void;
}

/**
 * Configures a Pan gesture builder with `.runOnJS(true)` unconditionally so Bridgeless RN 0.88 +
 * Reanimated 4.7 / Worklets 0.13 never attempt to invoke React JS callbacks synchronously on the UI runtime.
 */
export function configureSafePanGesture(
  base: SafePanGestureBuilder,
  handlers: SafePanGestureHandlers,
): SafePanGestureBuilder {
  let chain = base;
  if (typeof chain.runOnJS === 'function') {
    chain = chain.runOnJS(true);
  }
  if (typeof handlers.minDistance === 'number') {
    chain = chain.minDistance(handlers.minDistance);
  }
  if (handlers.activeOffsetX !== undefined && typeof chain.activeOffsetX === 'function') {
    chain = chain.activeOffsetX(handlers.activeOffsetX);
  }
  if (handlers.activeOffsetY !== undefined && typeof chain.activeOffsetY === 'function') {
    chain = chain.activeOffsetY(handlers.activeOffsetY);
  }
  if (handlers.failOffsetX !== undefined && typeof chain.failOffsetX === 'function') {
    chain = chain.failOffsetX(handlers.failOffsetX);
  }
  if (handlers.failOffsetY !== undefined && typeof chain.failOffsetY === 'function') {
    chain = chain.failOffsetY(handlers.failOffsetY);
  }
  if (handlers.onUpdate) {
    chain = chain.onUpdate(handlers.onUpdate);
  }
  if (handlers.onEnd) {
    chain = chain.onEnd(handlers.onEnd);
  }
  return chain;
}

export function createSafePanGesture(handlers: SafePanGestureHandlers): unknown {
  const base =
    GESTURE_HANDLER_AVAILABLE && rawGh?.Gesture?.Pan
      ? rawGh.Gesture.Pan()
      : createNoopPanBuilder();

  return configureSafePanGesture(base, handlers);
}

export function SafeGestureDetector({
  gesture,
  children,
}: {
  readonly gesture: unknown;
  readonly children?: ReactNode;
}) {
  if (GESTURE_HANDLER_AVAILABLE && rawGh?.GestureDetector) {
    return React.createElement(rawGh.GestureDetector, { gesture }, children);
  }
  return React.createElement(React.Fragment, null, children);
}
