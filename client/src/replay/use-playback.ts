import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import {
  advance,
  frameDurationMs,
  nextSpeed,
  pause,
  restPlayback,
  seek,
  startPlayback,
  togglePlaying,
  turnDurationMs,
  type Course,
  type Playback,
} from './playback';

type Options = {
  /** Names the match in front. Another one starts from its first turn. */
  matchKey: string;
  course: Course;
  /** Whether the device asks for less movement: then a match opens at rest. Null if unknown yet. */
  isMotionReduced: boolean | null;
  /** Stops the match where it is, until it is let go: a rule is open, or the screen is left. */
  isHeld: boolean;
};

/** Plays the match in front once, until it is paused or comes to rest. */
export function usePlayback({ matchKey, course, isMotionReduced, isHeld }: Options) {
  const key = `${matchKey} ${isMotionReduced}`;
  const [state, setState] = useState<{ key: string; playback: Playback }>({
    key: '',
    playback: pause(startPlayback(1)),
  });
  const { lastFrameIndex, markedFrameIndex } = course;
  let { playback } = state;
  if (state.key !== key) {
    const { speed } = playback;
    if (isMotionReduced === null) playback = pause(startPlayback(speed));
    else playback = isMotionReduced ? restPlayback(speed, course) : startPlayback(speed);
    setState({ key, playback });
  }

  const { speed } = playback;
  const isPlaying = playback.isPlaying && !isHeld;
  const durationMs = frameDurationMs(playback, course);
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(
      () =>
        setState((current) => ({
          ...current,
          playback: advance(current.playback, { lastFrameIndex, markedFrameIndex }),
        })),
      durationMs,
    );
    return () => clearTimeout(timer);
  }, [isPlaying, durationMs, lastFrameIndex, markedFrameIndex, playback.frameIndex]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') return;
      setState((current) => ({ ...current, playback: pause(current.playback) }));
    });
    return () => subscription.remove();
  }, []);

  const change = (changed: (current: Playback) => Playback) =>
    setState((current) => ({ ...current, playback: changed(current.playback) }));
  return {
    ...playback,
    lastFrameIndex,
    /** A bot slides while the match plays, and jumps when a person picks a turn. */
    stepDurationMs: isPlaying && !isMotionReduced ? turnDurationMs(lastFrameIndex, speed) : 0,
    toggle: () => change((current) => togglePlaying(current, course)),
    goTo: (index: number) => change((current) => seek(current, index, course)),
    goToMarked: () => change((current) => seek(current, markedFrameIndex, course)),
    pause: () => change(pause),
    changeSpeed: () => change((current) => ({ ...current, speed: nextSpeed(current.speed) })),
  };
}
