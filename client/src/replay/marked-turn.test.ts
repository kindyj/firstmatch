import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  defaultDuelChallenge,
  replayMatch,
  rivals,
  type BotFrame,
  type DuelEvent,
  type Replay,
} from '@firstmatch/shared';

import { markedTurnOf, momentsOf } from './marked-turn.ts';

const { settings } = defaultDuelChallenge;
const ready: BotFrame = {
  square: 0,
  bag: [],
  bagWeight: 0,
  score: 0,
  state: 'ready',
  firedRuleIndex: 0,
  wasStunned: false,
};
type Turn = { left?: Partial<BotFrame>; right?: Partial<BotFrame>; events?: DuelEvent[] };

/** A match told turn by turn. What a bot has stays as it was until a turn changes it. */
function matchOf(...turns: Turn[]): Replay {
  let left = ready;
  let right = ready;
  const frames = [{}, ...turns].map((turn: Turn) => {
    left = { ...left, ...turn.left };
    right = { ...right, ...turn.right };
    return { bots: { left, right }, turnips: [], gold: [], events: turn.events ?? [] };
  });
  const homes = { left: 64, right: 16 };
  return { kind: 'duel', seed: 1, fieldSizeSquares: 9, homes, rocks: [], frames };
}
const quiet = (count: number): Turn[] => Array.from({ length: count }, () => ({}));
const still = (count: number): Turn[] =>
  Array.from({ length: count }, () => ({ left: { firedRuleIndex: null } }));
const spill = (side: 'left' | 'right'): Turn => ({
  [side]: { bag: [] },
  events: [{ kind: 'knockedOver', side, spilledItemCount: 1 }],
});
const carry = (side: 'left' | 'right', ...bag: ('turnip' | 'gold')[]): Turn => ({
  [side]: { bag },
});
const score = (side: 'left' | 'right', total: number, points = total): Turn => ({
  [side]: { score: total },
  events: [{ kind: 'banked', side, points }],
});
const marked = (...turns: Turn[]) => markedTurnOf(matchOf(...turns), settings);

test('a lost match is marked at the spill of the most points, if twice them reach the gap', () => {
  const turns = [
    carry('left', 'turnip'),
    spill('left'),
    carry('left', 'gold'),
    spill('left'),
    carry('left', 'gold'),
    spill('left'),
  ];
  assert.deepEqual(marked(...turns, score('right', 6)), { frameIndex: 4, reason: 'knockedOver' });
  assert.deepEqual(marked(...turns, score('right', 7)), { frameIndex: 7, reason: 'fellBehind' });
});

test('a lost match with enough left in the bag is marked at its last turn', () => {
  const turns = [score('right', 3), carry('left', 'gold'), ...quiet(3)];
  assert.deepEqual(marked(...turns), { frameIndex: 5, reason: 'leftInBag' });
});

test('standing still counts from ten turns in a row, and the longest run is marked', () => {
  assert.deepEqual(marked(...still(10), score('right', 3)), {
    frameIndex: 1,
    reason: 'stoodStill',
  });
  const again = { left: { firedRuleIndex: 0 } };
  assert.deepEqual(marked(...still(10), again, ...still(11), score('right', 3)), {
    frameIndex: 12,
    reason: 'stoodStill',
  });
  assert.equal(marked(...still(9), again, score('right', 3)).reason, 'fellBehind');
});

test('turns sat out after a knock-over are not standing still', () => {
  const sat = still(12).map(() => ({ left: { firedRuleIndex: null, wasStunned: true } }));
  assert.equal(marked(...sat, score('right', 3)).reason, 'fellBehind');
});

test('failing all else, a lost match is marked where the rival took the lead for good', () => {
  const turns = [score('right', 2), score('left', 3), score('right', 5, 3), ...quiet(2)];
  assert.deepEqual(marked(...turns), { frameIndex: 3, reason: 'fellBehind' });
});

test("a won match is marked at the rival's spill, or where the player went ahead for good", () => {
  const spilled = [carry('right', 'gold'), spill('right')];
  assert.deepEqual(marked(...spilled, score('left', 6)), {
    frameIndex: 2,
    reason: 'knockedRivalOver',
  });
  assert.deepEqual(marked(...spilled, score('left', 7)), { frameIndex: 3, reason: 'wentAhead' });
});

test('a tied match is marked at the own spill, then the last levelling, then standing still', () => {
  const level = [score('left', 2), score('right', 2)];
  assert.deepEqual(marked(carry('left', 'turnip'), spill('left'), ...level), {
    frameIndex: 2,
    reason: 'knockedOver',
  });
  assert.deepEqual(marked(...level, ...quiet(2)), { frameIndex: 2, reason: 'madeLevel' });
  assert.deepEqual(marked(...quiet(2), ...still(3)), { frameIndex: 3, reason: 'stoodStill' });
  assert.deepEqual(marked(...quiet(3)), { frameIndex: 0, reason: 'nobodyScored' });
});

test('the other moments are the three of most points, in the order of the match', () => {
  const match = matchOf(
    score('right', 2),
    carry('left', 'gold'),
    spill('left'),
    score('right', 3, 1),
    score('right', 7, 4),
    score('right', 12, 5),
  );
  assert.deepEqual(
    momentsOf(match, settings, 6).map(({ frameIndex }) => frameIndex),
    [1, 3, 5],
  );
});

test('every match the engine plays gets a turn within it', () => {
  for (const { bot } of rivals.slice(0, 4)) {
    for (const rival of rivals) {
      for (let seed = 1; seed <= 5; seed++) {
        const replay = replayMatch(settings, seed, { bot, rival: rival.bot });
        const { frameIndex, reason } = markedTurnOf(replay, settings);
        assert.ok(replay.frames[frameIndex] !== undefined, reason);
        const { left, right } = replay.frames.at(-1)?.bots ?? {};
        if (left !== undefined && right !== undefined && left.score !== right.score) {
          assert.ok(frameIndex > 0, reason);
        }
      }
    }
  }
});
