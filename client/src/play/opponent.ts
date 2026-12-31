import { rivals, type Bot } from '@firstmatch/shared';

/** The bot on the other side: a built-in rival, or one from a friend's code. */
export type Opponent = { readonly id: string; readonly name: string; readonly bot: Bot };

export const FRIEND_ID = 'friend';

export function findOpponent(id: string, friendBot: Bot | null): Opponent | null {
  if (id === FRIEND_ID) {
    return friendBot === null ? null : { id, name: "Your friend's bot", bot: friendBot };
  }
  return rivals.find((rival) => rival.id === id) ?? null;
}
