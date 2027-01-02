/** How long a whole match takes to watch at the normal speed, without the stop on its way. */
const MATCH_DURATION_MS = 30_000;
/** How long the match holds on the turn that decided it. */
const HOLD_DURATION_MS = 2_000;
/** The turns before that one, which play at half the speed. */
const SLOW_TURNS = 2;

export const speeds = [0.5, 1, 2, 4] as const;
export type Speed = (typeof speeds)[number];

/** The match as it is played: which turn is its last, and which one decided it. */
export type Course = { readonly lastFrameIndex: number; readonly markedFrameIndex: number };

export type Playback = {
  readonly frameIndex: number;
  readonly isPlaying: boolean;
  readonly speed: Speed;
  /** Whether it came to rest by itself. Playing again then starts from the first turn. */
  readonly hasFinished: boolean;
};

export function startPlayback(speed: Speed): Playback {
  return { frameIndex: 0, isPlaying: true, speed, hasFinished: false };
}

/** On the turn that decided the match, as it is after the match has played. */
export function restPlayback(speed: Speed, { markedFrameIndex }: Course): Playback {
  return { frameIndex: markedFrameIndex, isPlaying: false, speed, hasFinished: true };
}

export function turnDurationMs(turnCount: number, speed: Speed): number {
  return MATCH_DURATION_MS / turnCount / speed;
}

/** How long the frame now in front stays there while the match plays. */
export function frameDurationMs(
  { frameIndex, speed }: Playback,
  { lastFrameIndex, markedFrameIndex }: Course,
): number {
  if (frameIndex === markedFrameIndex) return HOLD_DURATION_MS / speed;
  const turnMs = turnDurationMs(lastFrameIndex, speed);
  const isSlow = frameIndex < markedFrameIndex && frameIndex >= markedFrameIndex - SLOW_TURNS;
  return isSlow ? turnMs * 2 : turnMs;
}

/** One frame on. After the last it goes back to the marked turn and rests. */
export function advance(playback: Playback, course: Course): Playback {
  return playback.frameIndex >= course.lastFrameIndex
    ? restPlayback(playback.speed, course)
    : { ...playback, frameIndex: playback.frameIndex + 1 };
}

/** Pauses at a frame, so a person who looks for a moment can look at it. */
export function seek(playback: Playback, frameIndex: number, { lastFrameIndex }: Course): Playback {
  return {
    ...playback,
    frameIndex: Math.max(0, Math.min(frameIndex, lastFrameIndex)),
    isPlaying: false,
    hasFinished: false,
  };
}

export function pause(playback: Playback): Playback {
  return playback.isPlaying ? { ...playback, isPlaying: false } : playback;
}

export function togglePlaying(playback: Playback, { lastFrameIndex }: Course): Playback {
  if (playback.isPlaying) return pause(playback);
  const isOver = playback.hasFinished || playback.frameIndex >= lastFrameIndex;
  return isOver ? startPlayback(playback.speed) : { ...playback, isPlaying: true };
}

export function nextSpeed(speed: Speed): Speed {
  return speeds[(speeds.indexOf(speed) + 1) % speeds.length] ?? 1;
}

/** The frame at a place along the scrub bar. */
export function frameAt(offset: number, width: number, lastFrameIndex: number): number {
  if (width <= 0) return 0;
  return Math.round(Math.max(0, Math.min(offset / width, 1)) * lastFrameIndex);
}

/** How near a press has to be to a marked moment, on the screen, to mean that one. */
const SNAP_WIDTH = 10;

/** The frame a press means: a marked moment beside it, or else the one right under it. */
export function pressedFrame(
  offset: number,
  width: number,
  lastFrameIndex: number,
  moments: readonly number[],
): number {
  const pressed = frameAt(offset, width, lastFrameIndex);
  const distanceTo = (frameIndex: number) =>
    Math.abs((frameIndex / lastFrameIndex) * width - offset);
  const nearest = [...moments].sort((one, other) => distanceTo(one) - distanceTo(other))[0];
  return nearest !== undefined && distanceTo(nearest) <= SNAP_WIDTH ? nearest : pressed;
}
