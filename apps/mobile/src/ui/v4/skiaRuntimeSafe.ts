// Safe @shopify/react-native-skia runtime loader:
// - Resolves real Skia Canvas/Rect/LinearGradient/Path/vec synchronously in Metro (iOS/Android/Web).
// - Returns null gracefully in non-Skia Node Vitest suites without crashing module load.
import type { ComponentType, ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { optionalModule } from '../../lib/optionalModule';

export interface SkiaRuntimeLike {
  readonly Canvas: ComponentType<{
    readonly style?: StyleProp<ViewStyle>;
    readonly pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
    readonly children?: ReactNode;
  }>;
  readonly Rect: ComponentType<{
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly children?: ReactNode;
  }>;
  readonly LinearGradient: ComponentType<{
    readonly start: unknown;
    readonly end: unknown;
    readonly colors: readonly string[];
    readonly positions?: readonly number[];
  }>;
  readonly Path: ComponentType<{
    readonly path: string;
    readonly color: string;
    readonly transform?: readonly { readonly scale: number }[];
  }>;
  readonly vec: (x: number, y: number) => unknown;
}

const loadedSkia = optionalModule<SkiaRuntimeLike>(() => require('@shopify/react-native-skia'));

export function getSkiaRuntime(): SkiaRuntimeLike | null {
  if (
    loadedSkia &&
    typeof loadedSkia.Canvas === 'function' &&
    typeof loadedSkia.Rect === 'function' &&
    typeof loadedSkia.LinearGradient === 'function' &&
    typeof loadedSkia.Path === 'function' &&
    typeof loadedSkia.vec === 'function'
  ) {
    return loadedSkia;
  }
  return null;
}
