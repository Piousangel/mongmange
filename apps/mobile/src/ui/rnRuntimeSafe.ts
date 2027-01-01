// Safe runtime accessors for optional React Native APIs (Keyboard, BackHandler, Dimensions, Platform).
// Keeps real Metro/Android/iOS bindings intact while preventing Vitest v5 strict mock proxies
// from throwing when legacy test files mock a minimal subset of react-native.
import type { ComponentType } from 'react';
import * as RN from 'react-native';
import type { KeyboardLike } from './BottomSheet/keyboardLift';

export interface SafeStatusBarProps {
  readonly barStyle?: 'default' | 'light-content' | 'dark-content';
  readonly translucent?: boolean;
  readonly backgroundColor?: string;
}

export function getSafeStatusBar(): ComponentType<SafeStatusBarProps> | null {
  try {
    const sb = (RN as unknown as { readonly StatusBar?: ComponentType<SafeStatusBarProps> })
      .StatusBar;
    return typeof sb === 'function' ? sb : null;
  } catch {
    return null;
  }
}

export interface BackHandlerLike {
  readonly addEventListener: (
    eventName: 'hardwareBackPress',
    handler: () => boolean,
  ) => { readonly remove: () => void };
}

export function getSafeKeyboard(): KeyboardLike | undefined {
  try {
    const kb = (RN as unknown as { readonly Keyboard?: KeyboardLike }).Keyboard;
    return kb && typeof kb.addListener === 'function' ? kb : undefined;
  } catch {
    return undefined;
  }
}

export interface AppStateLike {
  readonly currentState?: string;
  readonly addEventListener: (
    eventName: 'change',
    handler: (nextState: string) => void,
  ) => { readonly remove?: () => void };
}

export function getSafeAppState(): AppStateLike | undefined {
  try {
    const appState = (RN as unknown as { readonly AppState?: AppStateLike }).AppState;
    return appState && typeof appState.addEventListener === 'function' ? appState : undefined;
  } catch {
    return undefined;
  }
}

export function getSafeBackHandler(): BackHandlerLike | undefined {
  try {
    const bh = (RN as unknown as { readonly BackHandler?: BackHandlerLike }).BackHandler;
    return bh && typeof bh.addEventListener === 'function' ? bh : undefined;
  } catch {
    return undefined;
  }
}

export function getSafePlatformOS(): string {
  try {
    const os = (RN as unknown as { readonly Platform?: { readonly OS?: string } }).Platform?.OS;
    return typeof os === 'string' ? os : 'ios';
  } catch {
    return 'ios';
  }
}

export function getSafeWindowDimensions(): { readonly width: number; readonly height: number } | null {
  try {
    const dims = (
      RN as unknown as {
        readonly Dimensions?: {
          readonly get?: (dim: 'window') => { readonly width: number; readonly height: number };
        };
      }
    ).Dimensions;
    if (dims && typeof dims.get === 'function') {
      const win = dims.get('window');
      if (win && win.width > 0 && win.height > 0) {
        return { width: win.width, height: win.height };
      }
    }
    return null;
  } catch {
    return null;
  }
}
