import { useEffect, useState } from 'react';

import { advance, nextSpeed, seek, startPlayback, togglePlaying, turnDurationMs } from './playback';

/** Plays a match of so many frames, one after another, until it is paused or over. */
export function usePlayback(frameCount: number) {
  const [playback, setPlayback] = useState(startPlayback);
  const { frameIndex, isPlaying, speed } = playback;
  const lastFrameIndex = frameCount - 1;
  const stepDurationMs = turnDurationMs(lastFrameIndex, speed);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(
      () => setPlayback((current) => advance(current, lastFrameIndex)),
      stepDurationMs,
    );
    return () => clearInterval(timer);
  }, [isPlaying, lastFrameIndex, stepDurationMs]);

  return {
    frameIndex,
    lastFrameIndex,
    isPlaying,
    speed,
    /** A bot slides while the match plays, and jumps when a person picks a turn. */
    stepDurationMs: isPlaying ? stepDurationMs : 0,
    toggle: () => setPlayback((current) => togglePlaying(current, lastFrameIndex)),
    goTo: (index: number) => setPlayback((current) => seek(current, index, lastFrameIndex)),
    changeSpeed: () => setPlayback((current) => ({ ...current, speed: nextSpeed(current.speed) })),
  };
}
