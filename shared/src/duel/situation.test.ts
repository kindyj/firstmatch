import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DuelSettings } from './challenge.ts';
import { mirrorOf, squareAt } from './field.ts';
import { createDuelMap } from './map.ts';
import { createSituation } from './situation.ts';
import { createDuelState, type DuelState } from './state.ts';
import { bareSettings } from './testing-settings.ts';

const at = (row: number, column: number) => squareAt(row, column, bareSettings.fieldSizeSquares);

function stateWith(change: (state: DuelState) => void, settings: DuelSettings = bareSettings) {
  const state = createDuelState(createDuelMap(settings, 1), settings);
  change(state);
  return state;
}

test('distances are counted in steps, to the nearest of each kind', () => {
  const state = stateWith(({ bots, items }) => {
    bots.left.square = at(5, 5);
    bots.right.square = at(5, 8);
    items[at(3, 5)] = 'turnip';
    items[at(5, 4)] = 'gold';
    items[at(9, 9)] = 'gold';
  });
  const { read } = createSituation(state, 'left', bareSettings);
  assert.equal(read('nearestTurnip'), 2);
  assert.equal(read('nearestGold'), 1);
  assert.equal(read('rival'), 3);
  assert.equal(read('myHome'), 8);
});

test('what is not there, and a rival safe at home, read as nothing', () => {
  const { read } = createSituation(
    stateWith(() => {}),
    'left',
    bareSettings,
  );
  assert.equal(read('nearestTurnip'), 'nothing');
  assert.equal(read('nearestGold'), 'nothing');
  assert.equal(read('rival'), 'nothing');
  assert.equal(read('myHome'), 0);
});

test('bags, leads and turns left are read from the side of the bot that asks', () => {
  const state = stateWith((duel) => {
    duel.bots.left.bagWeight = 1;
    duel.bots.right.bagWeight = 4;
    duel.bots.left.score = 10;
    duel.bots.right.score = 7;
    duel.turnsLeft = 33;
  });
  const checks = ['myBag', 'rivalBag', 'bagsCompared', 'myLead', 'rivalLead', 'turnsLeft'];
  const readAll = (side: 'left' | 'right') =>
    checks.map(createSituation(state, side, bareSettings).read);
  assert.deepEqual(readAll('left'), [1, 4, -3, 3, -3, 33]);
  assert.deepEqual(readAll('right'), [4, 1, 3, -3, 3, 33]);
});

test('an unknown check or action is refused rather than read as anything', () => {
  const situation = createSituation(
    stateWith(() => {}),
    'left',
    bareSettings,
  );
  assert.throws(() => situation.read('moon'), /moon/);
  assert.throws(() => situation.plan('explode'), /explode/);
});

test('going for an item steps toward it, and only when it fits the bag', () => {
  const state = stateWith(({ bots, items }) => {
    bots.left.square = at(5, 5);
    items[at(5, 7)] = 'turnip';
    items[at(5, 2)] = 'gold';
  });
  const { plan } = createSituation(state, 'left', bareSettings);
  assert.equal(plan('goToTurnip'), at(5, 6));
  assert.equal(plan('goToGold'), at(5, 4));
  state.bots.left.bagWeight = 4;
  assert.equal(plan('goToTurnip'), at(5, 6));
  assert.equal(plan('goToGold'), null, 'gold weighs 2 and only 1 is free');
  state.bots.left.bagWeight = 5;
  assert.equal(plan('goToTurnip'), null);
});

test('actions that cannot be done have no move', () => {
  const state = stateWith(() => {});
  const { plan } = createSituation(state, 'left', bareSettings);
  assert.equal(plan('goToTurnip'), null, 'nothing grows here');
  assert.equal(plan('goHome'), null, 'already home');
  assert.equal(plan('chaseRival'), null, 'the rival is safe at home');
  assert.equal(plan('runFromRival'), null, 'nothing to run from');
  state.bots.left.square = at(5, 5);
  assert.equal(plan('goToCenter'), null, 'already there');
  state.bots.left.square = at(10, 0);
  state.bots.right.square = at(5, 5);
  assert.equal(plan('runFromRival'), null, 'cornered');
});

test('waiting is always possible, and chasing and running go opposite ways', () => {
  const state = stateWith(({ bots }) => {
    bots.left.square = at(5, 5);
    bots.right.square = at(5, 7);
  });
  const { plan } = createSituation(state, 'left', bareSettings);
  assert.equal(plan('wait'), at(5, 5));
  assert.equal(plan('chaseRival'), at(5, 6));
  assert.ok([at(5, 4), at(4, 5), at(6, 5)].includes(plan('runFromRival') ?? -1));
});

test('between items as near as each other, the sides choose as mirror images', () => {
  const size = bareSettings.fieldSizeSquares;
  const itemSquares = [at(4, 4), at(4, 6), at(6, 4), at(6, 6)];
  const state = stateWith(({ bots, items }) => {
    for (const square of itemSquares) items[square] = 'turnip';
    bots.left.square = at(5, 5);
    bots.right.square = at(5, 5);
  });
  const left = createSituation(state, 'left', bareSettings).plan('goToTurnip');
  const right = createSituation(state, 'right', bareSettings).plan('goToTurnip');
  assert.equal(right, mirrorOf(left ?? -1, size));
});
