// v5.0 Safe-Area Helper (Dynamic Island top inset + Home Indicator bottom inset parity on iOS & Android)
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface SafeInsets {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

const ZERO_INSETS: SafeInsets = { top: 0, bottom: 0, left: 0, right: 0 };

export function useSafeInsetsSafe(): SafeInsets {
  try {
    const insets = useSafeAreaInsets();
    if (insets && typeof insets.top === 'number') {
      return insets;
    }
    return ZERO_INSETS;
  } catch {
    return ZERO_INSETS;
  }
}
