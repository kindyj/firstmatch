import type {
  DuelAction,
  DuelCheck,
  DuelSettings,
  Reading,
  Replay,
  Rule,
  RuleReading,
} from '@firstmatch/shared';

/** What is said beside a rule: a verdict, and what was found. */
export type Verdict = {
  readonly kind: RuleReading['kind'];
  readonly words: string;
  readonly found: string;
};

/** What a check found, short enough to stand beside a rule. */
function foundWords(check: string, reading: Reading): string {
  if (reading === 'nothing') return check === 'rival' ? 'at its home' : 'none there';
  const points = `${Math.abs(reading)} ${Math.abs(reading) === 1 ? 'point' : 'points'}`;
  switch (check as DuelCheck) {
    case 'always':
      return '';
    case 'nearestTurnip':
    case 'nearestGold':
    case 'rival':
    case 'myHome':
      return `${reading} ${reading === 1 ? 'step' : 'steps'}`;
    case 'myBag':
    case 'rivalBag':
      return `held ${reading}`;
    case 'bagsCompared':
      return reading === 0 ? 'the same' : reading > 0 ? 'heavier' : 'lighter';
    case 'myLead':
    case 'rivalLead':
      if (reading >= 0) return points;
      return `${check === 'myLead' ? 'you are' : 'rival is'} ${-reading} behind`;
    case 'turnsLeft':
      return `${reading} left`;
  }
}

/** Why an action had no move, from the frame the bot decided in. */
function blockedWords(
  action: string,
  { frames, homes, fieldSizeSquares }: Replay,
  turn: number,
  settings: DuelSettings,
): string {
  const bots = frames[turn - 1]?.bots;
  if (bots === undefined) return '';
  const { square, bagWeight } = bots.left;
  const isRivalHome = bots.right.square === homes.right;
  const nearest = (weight: number) =>
    bagWeight + weight > settings.bagCapacityWeight ? 'bag full' : 'none there';
  switch (action as DuelAction) {
    case 'goToTurnip':
      return nearest(settings.turnipWeight);
    case 'goToGold':
      return nearest(settings.goldWeight);
    case 'goHome':
      return 'at home';
    case 'chaseRival':
      return isRivalHome ? 'rival is home' : 'no way there';
    case 'runFromRival':
      return isRivalHome ? 'rival is home' : 'cornered';
    case 'goToCenter':
      return square === (fieldSizeSquares ** 2 - 1) / 2 ? 'at the center' : 'no way there';
    case 'wait':
      return '';
  }
}

/** Says what became of a rule on a turn. */
export function verdictOf(
  reading: RuleReading,
  rule: Rule,
  replay: Replay,
  turn: number,
  settings: DuelSettings,
): Verdict {
  const { kind } = reading;
  switch (kind) {
    case 'fired':
      return { kind, words: 'Fired', found: '' };
    case 'notRead':
      return { kind, words: 'Not read', found: '' };
    case 'doesNotFit':
      return { kind, words: 'No', found: foundWords(reading.condition.check, reading.reading) };
    case 'cannotBeDone':
      return {
        kind,
        words: 'Fits, but',
        found: blockedWords(rule.action, replay, turn, settings),
      };
  }
}
