import { rivals, type Bot } from '@firstmatch/shared';

import { isRivalOpen } from '../progress/index.ts';

/** The bot on the other side: a built-in rival, or one from a friend's code. */
export type Opponent = { readonly id: string; readonly name: string; readonly bot: Bot };

export const FRIEND_ID = 'friend';

export type Meeting =
  | { readonly kind: 'ready'; readonly opponent: Opponent }
  | { readonly kind: 'locked'; readonly name: string; readonly nameBefore: string }
  | { readonly kind: 'noFriendBot' }
  | { readonly kind: 'unknown' };

type Known = { readonly defeatedRivalIds: readonly string[]; readonly friendBot: Bot | null };

/** The bot an address names, whether or not the player may play it yet. */
export function findOpponent(id: string, friendBot: Bot | null): Opponent | null {
  if (id === FRIEND_ID) return friendBot && { id, name: 'Friend', bot: friendBot };
  return rivals.find((rival) => rival.id === id) ?? null;
}

/** Whether the player can play against the bot with this id, and if not, why. */
export function meetOpponent(id: string, { defeatedRivalIds, friendBot }: Known): Meeting {
  const opponent = findOpponent(id, friendBot);
  if (opponent === null) return { kind: id === FRIEND_ID ? 'noFriendBot' : 'unknown' };
  if (id === FRIEND_ID || isRivalOpen(defeatedRivalIds, id)) return { kind: 'ready', opponent };
  const before = rivals[rivals.findIndex((rival) => rival.id === id) - 1];
  return { kind: 'locked', name: opponent.name, nameBefore: before?.name ?? '' };
}
