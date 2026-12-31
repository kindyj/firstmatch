/** How long a whole match takes to watch at the normal speed. */
const MATCH_DURATION_MS = 30_000;

export const speeds = [0.5, 1, 2, 4] as const;
export type Speed = (typeof speeds)[number];

export type Playback = {
  readonly frameIndex: number;
  readonly isPlaying: boolean;
  readonly speed: Speed;
};

export const startPlayback: Playback = { frameIndex: 0, isPlaying: true, speed: 1 };

export function turnDurationMs(turnCount: number, speed: Speed): number {
  return MATCH_DURATION_MS / turnCount / speed;
}

/** One frame on. It stops at the last. */
export function advance(playback: Playback, lastFrameIndex: number): Playback {
  const frameIndex = Math.min(playback.frameIndex + 1, lastFrameIndex);
  return { ...playback, frameIndex, isPlaying: playback.isPlaying && frameIndex < lastFrameIndex };
}

/** Pauses at a frame, so a person who looks for a moment can look at it. */
export function seek(playback: Playback, frameIndex: number, lastFrameIndex: number): Playback {
  return {
    ...playback,
    frameIndex: Math.max(0, Math.min(frameIndex, lastFrameIndex)),
    isPlaying: false,
  };
}

export function togglePlaying(playback: Playback, lastFrameIndex: number): Playback {
  if (playback.isPlaying) return { ...playback, isPlaying: false };
  const isAtEnd = playback.frameIndex >= lastFrameIndex;
  return { ...playback, frameIndex: isAtEnd ? 0 : playback.frameIndex, isPlaying: true };
}

export function nextSpeed(speed: Speed): Speed {
  return speeds[(speeds.indexOf(speed) + 1) % speeds.length] ?? 1;
}

/** The frame at a place along the scrub bar. */
export function frameAt(offset: number, width: number, lastFrameIndex: number): number {
  if (width <= 0) return 0;
  return Math.round(Math.max(0, Math.min(offset / width, 1)) * lastFrameIndex);
}
