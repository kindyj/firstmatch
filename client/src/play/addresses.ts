import { rivals } from '@firstmatch/shared';

import { nextRival } from '../progress/index.ts';

import { findOpponent } from './opponent.ts';

const playAddress = (rivalId: string) =>
  ({ pathname: '/play/[rivalId]', params: { rivalId } }) as const;

/** Where the player's rules are: over a match against the next rival, or the last one of all. */
export function rulesAddress(defeatedRivalIds: readonly string[]) {
  const rival = nextRival(defeatedRivalIds) ?? rivals.at(-1);
  return playAddress(rival?.id ?? '');
}

/**
 * Where an address of an older version leads: `/replay` named a rival, and `/rules` none. The match
 * of a `/replay` address is not opened, since the screen shows the player's own series.
 */
export function addressNow(rivalId: unknown, defeatedRivalIds: readonly string[]) {
  const isKnown = typeof rivalId === 'string' && findOpponent(rivalId, []) !== null;
  return isKnown ? playAddress(rivalId) : rulesAddress(defeatedRivalIds);
}
