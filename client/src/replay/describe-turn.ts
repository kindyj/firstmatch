import {
  describeAction,
  type Bot,
  type BotFrame,
  type DuelEvent,
  type DuelSettings,
  type Replay,
  type ReplayFrame,
  type Side,
  type Vocabulary,
} from '@firstmatch/shared';

import { spilledPoints, stillTurnCount, type MarkedTurn, type MarkReason } from './marked-turn.ts';

const countOf = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export type Told = {
  readonly replay: Replay;
  readonly bot: Bot;
  readonly rivalName: string;
  readonly vocabulary: Vocabulary;
  readonly settings: DuelSettings;
  readonly marked: MarkedTurn;
  /** Where each rule of the bot stands on the screen, counted from 1. */
  readonly ruleNumbers: readonly number[];
};

function describeEvent(event: DuelEvent, frameIndex: number, told: Told): string {
  const { replay, rivalName, settings } = told;
  const isMine = event.side === 'left';
  if (event.kind === 'banked') {
    return isMine ? `you bank ${event.points}` : `${rivalName} banks ${event.points}`;
  }
  const worth = countOf(spilledPoints(replay, frameIndex, event.side, settings), 'point');
  const spilled = `${event.spilledItemCount}, worth ${worth}`;
  return isMine ? `you spill ${spilled}` : `${rivalName} spills ${spilled}`;
}

/** What is added on the turn that decided the match. */
function describeMark(reason: MarkReason, { replay, marked }: Told): string {
  const carried = replay.frames.at(-1)?.bots.left.bag.length ?? 0;
  switch (reason) {
    // All four are said with what happened on the turn.
    case 'knockedOver':
    case 'knockedRivalOver':
    case 'fellBehind':
    case 'wentAhead':
      return '';
    case 'leftInBag':
      return `the match ends with ${carried} still in your bag`;
    case 'stoodStill':
      return `your bot has no rule to follow for ${countOf(stillTurnCount(replay, marked.frameIndex), 'turn')}`;
    case 'madeLevel':
      return 'the scores stay level';
    case 'nobodyScored':
      return 'nobody scored in this match';
  }
}

/** Who took the lead for good on the marked turn, if that is why it is marked. */
function leaderBy(reason: MarkReason): Side | null {
  if (reason === 'wentAhead') return 'left';
  return reason === 'fellBehind' ? 'right' : null;
}

/** Why the player's bot did what it did, when nothing else happened. */
function describeDeed(
  { firedRuleIndex, wasStunned }: BotFrame,
  { bot, vocabulary, ruleNumbers }: Told,
): string {
  if (wasStunned) return 'knocked over, so your bot sits it out';
  const rule = firedRuleIndex === null ? undefined : bot[firedRuleIndex];
  if (firedRuleIndex === null || rule === undefined) {
    return 'no rule can be followed, so your bot stands still';
  }
  return `rule ${ruleNumbers[firedRuleIndex] ?? firedRuleIndex + 1}, ${describeAction(vocabulary, rule.action)}`;
}

/** Every sentence of a match, in its order. */
export function sentencesOf(told: Told): readonly string[] {
  return told.replay.frames.map((_, frameIndex) => describeTurn(frameIndex, told));
}

/** One sentence on a turn: what happened, or else which rule was followed. */
export function describeTurn(frameIndex: number, told: Told): string {
  const frame = told.replay.frames[frameIndex];
  if (frame === undefined) return '';
  const { reason, frameIndex: markedFrameIndex } = told.marked;
  const mark = frameIndex === markedFrameIndex ? describeMark(reason, told) : '';
  if (frameIndex === 0) return `Turn 0: ${mark === '' ? 'the match begins' : mark}`;
  const leader = frameIndex === markedFrameIndex ? leaderBy(reason) : null;
  // The one who takes the lead is told last, with that after it.
  const events = [...frame.events].sort(
    (one, other) => Number(one.side === leader) - Number(other.side === leader),
  );
  const parts = [...events.map((event) => describeEvent(event, frameIndex, told)), mark];
  const lead = leader === null ? '' : ` and ${leader === 'left' ? 'lead' : 'leads'} for good`;
  const happened = parts.filter((part) => part !== '').join(', and ') + lead;
  return `Turn ${frameIndex}: ${happened === '' ? describeDeed(frame.bots.left, told) : happened}`;
}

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
