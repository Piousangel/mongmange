// Shared expo-audio native lifecycle disposal helper.
// On Android, expo-audio's AudioPlayer.remove() only deletes the JS map entry and skips
// AudioPlayer.releasePlayer() / MediaSession.release() / ExoPlayer.release().
// Calling SharedObject.prototype.release() immediately frees native MediaSession & ExoPlayer.
export interface ReleasableExpoAudioPlayer {
  volume?: number;
  pause?: () => void;
  remove?: () => void;
  release?: () => void;
  seekTo?: (seconds: number) => Promise<void> | void;
}

export function disposeExpoAudioPlayer(player: ReleasableExpoAudioPlayer | null | undefined): void {
  if (!player) return;
  try {
    if (typeof player.volume === 'number') {
      player.volume = 0;
    }
  } catch {
    // ignore already-released player
  }
  try {
    player.pause?.();
  } catch {
    // ignore pause errors during disposal
  }
  try {
    player.remove?.();
  } catch {
    // ignore map removal errors during disposal
  }
  try {
    player.release?.();
  } catch {
    // ignore idempotent SharedObject.release() errors
  }
}
