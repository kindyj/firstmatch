import {
  describeRule,
  type Bot,
  type BotFrame,
  type DuelEvent,
  type ReplayFrame,
  type Vocabulary,
} from '@firstmatch/shared';

export type TurnWords = {
  /** The rule that fired, counted from 1, or null when none did. */
  readonly ruleNumber: number | null;
  readonly words: string;
};

/** What is said of a turn on which no rule fired. */
export const stillWords = {
  start: 'The match begins',
  stunned: 'Knocked over, so it sits this turn out',
  noRule: 'No rule can be followed, so it stands still',
} as const;

/** Says why the player's bot did what the frame shows. */
export function describeTurn(
  { firedRuleIndex, wasStunned }: BotFrame,
  frameIndex: number,
  bot: Bot,
  vocabulary: Vocabulary,
): TurnWords {
  if (frameIndex === 0) return { ruleNumber: null, words: stillWords.start };
  if (wasStunned) return { ruleNumber: null, words: stillWords.stunned };
  const rule = firedRuleIndex === null ? undefined : bot[firedRuleIndex];
  if (firedRuleIndex === null || rule === undefined) {
    return { ruleNumber: null, words: stillWords.noRule };
  }
  return { ruleNumber: firedRuleIndex + 1, words: describeRule(vocabulary, rule) };
}

export function describeEvent(event: DuelEvent, rivalName: string): string {
  const isMine = event.side === 'left';
  if (event.kind === 'banked') {
    const points = countOf(event.points, 'point');
    return isMine ? `You bank ${points}` : `${rivalName} banks ${points}`;
  }
  return isMine
    ? `You are knocked over and spill ${event.spilledItemCount}`
    : `${rivalName} is knocked over and spills ${event.spilledItemCount}`;
}

const countOf = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** The field in words, for a person who does not see it. */
export function describeField({ bots, turnips, gold }: ReplayFrame, rivalName: string): string {
  const describeBot = ({ score, bag, state }: BotFrame, name: string, isMe: boolean) => {
    const parts = [
      `${isMe ? 'have' : 'has'} ${countOf(score, 'point')}`,
      `${isMe ? 'carry' : 'carries'} ${bag.length}`,
      ...(state === 'stunned' ? [`${isMe ? 'are' : 'is'} knocked over`] : []),
      ...(state === 'shielded' ? ['cannot be knocked over'] : []),
    ];
    const last = parts.pop();
    return `${name} ${parts.join(', ')} and ${last}.`;
  };
  const things = `${countOf(turnips.length, 'turnip')}, ${gold.length} gold`;
  return `${describeBot(bots.left, 'You', true)} ${describeBot(bots.right, rivalName, false)} On the field: ${things}.`;
}
