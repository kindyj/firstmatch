import type { Bot } from '@firstmatch/shared';

/**
 * Where the rule that fired stands in the player's list now, counted from 1. Null when none fired,
 * or when the rule was changed or deleted since the match.
 */
export function ruleToOpen(watched: Bot, ruleNumber: number | null, current: Bot): number | null {
  const fired = ruleNumber === null ? undefined : watched[ruleNumber - 1];
  if (fired === undefined) return null;
  const spelled = JSON.stringify(fired);
  const index = current.findIndex((rule) => JSON.stringify(rule) === spelled);
  return index === -1 ? null : index + 1;
}
