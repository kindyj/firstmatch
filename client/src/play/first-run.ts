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

type Written = {
  readonly id: number;
  readonly conditions: readonly unknown[];
  readonly action: string | null;
};

/** Where a new player is: the blanks of the first rule, and then closing it, which plays it. */
export function guideStep(
  drafts: readonly Written[],
  openId: number | null,
  startingRuleCount: number,
): GuideStep {
  // The rule being written is the one that is open, or else the one with a blank.
  const isBlank = ({ conditions, action }: Written) => conditions.length === 0 || action === null;
  const unfinished = drafts.find(isBlank);
  if (unfinished !== undefined) {
    const isUntouched = unfinished.conditions.length === 0 && unfinished.action === null;
    return isUntouched ? 'firstBlank' : 'otherBlank';
  }
  return drafts.length > startingRuleCount && openId !== null ? 'done' : 'over';
}
