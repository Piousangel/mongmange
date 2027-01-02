// Safe react-native-gesture-handler runtime adapter (H-07):
// - Uses real GestureDetector + Gesture.Pan() on iOS/Android/Web.
// - Falls back cleanly to a passthrough wrapper in headless Node Vitest without crashing.
import React, { type ComponentType, type ReactNode } from 'react';
import { optionalModule } from '../../lib/optionalModule';

export interface PanUpdateEventLike {
  readonly translationX: number;
  readonly translationY: number;
  readonly velocityX?: number;
  readonly velocityY?: number;
}

export interface SafePanGestureBuilder {
  readonly minDistance: (distance: number) => SafePanGestureBuilder;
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
    minDistance: () => noop,
    onUpdate: () => noop,
    onEnd: () => noop,
  };
  return noop;
}

export function createSafePanGesture(handlers: {
  readonly minDistance?: number;
  readonly onUpdate?: (ev: PanUpdateEventLike) => void;
  readonly onEnd?: (ev: PanUpdateEventLike) => void;
}): unknown {
  const base =
    GESTURE_HANDLER_AVAILABLE && rawGh?.Gesture?.Pan
      ? rawGh.Gesture.Pan()
      : createNoopPanBuilder();

  let chain = base;
  if (typeof handlers.minDistance === 'number') {
    chain = chain.minDistance(handlers.minDistance);
  }
  if (handlers.onUpdate) {
    chain = chain.onUpdate(handlers.onUpdate);
  }
  if (handlers.onEnd) {
    chain = chain.onEnd(handlers.onEnd);
  }
  return chain;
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
