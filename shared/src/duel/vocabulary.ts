import {
  type ActionDefinition,
  type BotLimits,
  type CheckDefinition,
  restrictVocabulary,
  type Vocabulary,
} from '../rules/index.ts';
import type { DuelSettings } from './challenge.ts';

export type DuelCheck =
  | 'always'
  | 'nearestTurnip'
  | 'nearestGold'
  | 'rival'
  | 'myHome'
  | 'myBag'
  | 'rivalBag'
  | 'bagsCompared'
  | 'myLead'
  | 'rivalLead'
  | 'turnsLeft';

export type DuelAction =
  'goToTurnip' | 'goToGold' | 'goHome' | 'chaseRival' | 'runFromRival' | 'goToCenter' | 'wait';

const TURNS_LEFT_STEP = 5;
const LARGEST_LEAD_POINTS = 30;

const actions: Record<DuelAction, ActionDefinition> = {
  goToTurnip: { letter: 'T', phrase: 'go to the nearest turnip' },
  goToGold: { letter: 'G', phrase: 'go to the nearest gold' },
  goHome: { letter: 'H', phrase: 'go home' },
  chaseRival: { letter: 'C', phrase: 'chase the rival' },
  runFromRival: { letter: 'R', phrase: 'run from the rival' },
  goToCenter: { letter: 'M', phrase: 'go to the center' },
  wait: { letter: 'W', phrase: 'wait' },
};

/** What a rule can say in a duel. The numbers on offer follow the challenge's settings. */
export function createDuelVocabulary(settings: DuelSettings): Vocabulary {
  const { fieldSizeSquares, bagCapacityWeight, turnCount } = settings;
  const distance = {
    comparisons: { atMost: 'is within', moreThan: 'is not within' },
    numbers: {
      minimum: 1,
      maximum: fieldSizeSquares,
      step: 1,
      unit: { one: 'step', many: 'steps' },
    },
  };
  const bag = {
    comparisons: {
      atLeast: 'holds at least',
      lessThan: 'holds less than',
      exactly: 'holds exactly',
    },
    numbers: { minimum: 0, maximum: bagCapacityWeight, step: 1, leastReading: 0 },
  };
  const lead = {
    comparisons: { atLeast: 'is at least', lessThan: 'is under' },
    numbers: {
      minimum: 1,
      maximum: LARGEST_LEAD_POINTS,
      step: 1,
      unit: { one: 'point', many: 'points' },
    },
  };
  const checks: Record<DuelCheck, CheckDefinition> = {
    always: { letter: 'A', phrase: 'always' },
    nearestTurnip: { letter: 'T', phrase: 'the nearest turnip', ...distance },
    nearestGold: { letter: 'G', phrase: 'the nearest gold', ...distance },
    rival: { letter: 'R', phrase: 'the rival', ...distance },
    myHome: { letter: 'H', phrase: 'my home', ...distance },
    myBag: { letter: 'B', phrase: 'my bag', ...bag },
    rivalBag: { letter: 'E', phrase: "the rival's bag", ...bag },
    bagsCompared: {
      letter: 'C',
      phrase: 'my bag',
      name: 'my bag by weight',
      comparisons: {
        lessThan: "is lighter than the rival's",
        moreThan: "is heavier than the rival's",
        exactly: "weighs the same as the rival's",
      },
    },
    myLead: { letter: 'L', phrase: 'my lead', ...lead },
    rivalLead: { letter: 'D', phrase: "the rival's lead", ...lead },
    turnsLeft: {
      letter: 'U',
      phrase: 'the turns left',
      comparisons: { lessThan: 'are under', atLeast: 'are at least' },
      numbers: {
        minimum: TURNS_LEFT_STEP,
        maximum: (Math.ceil(turnCount / TURNS_LEFT_STEP) - 1) * TURNS_LEFT_STEP,
        step: TURNS_LEFT_STEP,
      },
    },
  };
  return { kind: 'duel', letter: 'D', checks, actions };
}

/** What a bot may be made of in a duel: everything, or only the checks a player has unlocked. */
export function duelLimits(
  settings: DuelSettings,
  unlockedChecks?: readonly DuelCheck[],
): BotLimits {
  const vocabulary = createDuelVocabulary(settings);
  return {
    vocabulary: unlockedChecks ? restrictVocabulary(vocabulary, unlockedChecks) : vocabulary,
    maxRules: settings.maxRules,
    maxConditionsPerRule: settings.maxConditionsPerRule,
  };
}
