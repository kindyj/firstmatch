import {
  describeRule,
  type Bot,
  type BotFrame,
  type DuelEvent,
  type Vocabulary,
} from '@firstmatch/shared';

export type TurnWords = {
  /** The rule that fired, counted from 1, or null when none did. */
  readonly ruleNumber: number | null;
  readonly words: string;
};

/** Says why the player's bot did what the frame shows. */
export function describeTurn(
  { firedRuleIndex, wasStunned }: BotFrame,
  frameIndex: number,
  bot: Bot,
  vocabulary: Vocabulary,
): TurnWords {
  if (frameIndex === 0) return { ruleNumber: null, words: 'The match begins' };
  if (wasStunned) return { ruleNumber: null, words: 'Knocked over, so it sits this turn out' };
  const rule = firedRuleIndex === null ? undefined : bot[firedRuleIndex];
  if (firedRuleIndex === null || rule === undefined) {
    return { ruleNumber: null, words: 'No rule can be followed, so it stands still' };
  }
  return { ruleNumber: firedRuleIndex + 1, words: describeRule(vocabulary, rule) };
}

export function describeEvent(event: DuelEvent, rivalName: string): string {
  const isMine = event.side === 'left';
  if (event.kind === 'banked') {
    const points = `${event.points} ${event.points === 1 ? 'point' : 'points'}`;
    return isMine ? `You bank ${points}` : `${rivalName} banks ${points}`;
  }
  return isMine
    ? `You are knocked over and spill ${event.spilledItemCount}`
    : `${rivalName} is knocked over and spills ${event.spilledItemCount}`;
}
