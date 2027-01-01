import type { Bot } from '@firstmatch/shared';

/** What the walkthrough asks for next. */
export type GuideStep = 'firstBlank' | 'otherBlank' | 'done' | 'over';

type Known = { readonly defeatedRivalIds: readonly string[]; readonly bot: Bot };

/** A player is new while no rival is beaten and the bot is still the one the game starts with. */
export function isNewPlayer(game: Known, freshBot: Bot): boolean {
  return (
    game.defeatedRivalIds.length === 0 && JSON.stringify(game.bot) === JSON.stringify(freshBot)
  );
}

type Written = { readonly conditions: readonly unknown[]; readonly action: string | null };

/**
 * Where a new player is: the blanks of the first rule, and then closing it, which plays it. Once it
 * says "over" the walkthrough has ended and is not asked about again.
 */
export function guideStep(
  drafts: readonly Written[],
  openId: number | null,
  isNew: boolean,
): GuideStep {
  // The bot has changed, so what is said about it at the start no longer holds.
  if (!isNew) return openId === null ? 'over' : 'done';
  const blank = drafts.find(({ conditions, action }) => conditions.length === 0 || action === null);
  if (blank === undefined) return 'over';
  return blank.conditions.length === 0 && blank.action === null ? 'firstBlank' : 'otherBlank';
}
