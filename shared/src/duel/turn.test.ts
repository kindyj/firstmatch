import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRandom } from '../random/index.ts';
import type { Bot } from '../rules/index.ts';
import type { DuelSettings } from './challenge.ts';
import { squareAt } from './field.ts';
import { createDuelMap } from './map.ts';
import { createDuelState, type DuelState, type ItemKind } from './state.ts';
import { bareSettings } from './testing-settings.ts';
import { playTurn } from './turn.ts';

const at = (row: number, column: number) => squareAt(row, column, bareSettings.fieldSizeSquares);
const always = (action: string): Bot => [
  { join: 'and', conditions: [{ check: 'always' }], action },
];

function duel(left: Bot, right: Bot, settings: DuelSettings = bareSettings, seed = 1) {
  const state = createDuelState(createDuelMap(settings, 1), settings);
  const random = createRandom(seed);
  return { state, play: () => playTurn(state, { left, right }, settings, random) };
}

function fillBag(state: DuelState, side: 'left' | 'right', bag: ItemKind[]) {
  state.bots[side].bag = bag;
  state.bots[side].bagWeight = bag.reduce((sum, kind) => sum + (kind === 'gold' ? 2 : 1), 0);
}

const itemCount = (state: DuelState) => state.items.filter((item) => item !== null).length;

test('a bot picks up an item it steps on, and it scores only once it is home', () => {
  const { state, play } = duel(
    [
      {
        join: 'and',
        conditions: [{ check: 'myBag', comparison: 'atLeast', number: 1 }],
        action: 'goHome',
      },
      ...always('goToGold'),
    ],
    always('wait'),
  );
  state.items[at(8, 1)] = 'gold';
  assert.deepEqual(play().events, []);
  assert.deepEqual(state.bots.left.bag, ['gold']);
  assert.equal(state.bots.left.bagWeight, 2);
  assert.equal(state.bots.left.score, 0);
  assert.equal(itemCount(state), 0);
  assert.deepEqual(play().events, [{ kind: 'banked', side: 'left', points: 3 }]);
  assert.equal(state.bots.left.score, 3);
  assert.deepEqual(state.bots.left.bag, []);
  assert.equal(state.bots.left.bagWeight, 0);
});

test('an item too heavy for the bag stays on the field', () => {
  const { state, play } = duel(always('goToCenter'), always('wait'));
  state.bots.left.square = at(5, 4);
  fillBag(state, 'left', ['gold', 'gold']);
  state.items[at(5, 5)] = 'gold';
  play();
  assert.equal(state.bots.left.square, at(5, 5));
  assert.equal(state.items[at(5, 5)], 'gold');
});

test('when two bots collide the lighter knocks the heavier over and its bag spills', () => {
  const { state, play } = duel(always('goToCenter'), always('goToCenter'));
  state.bots.left.square = at(5, 4);
  state.bots.right.square = at(5, 6);
  fillBag(state, 'left', ['turnip']);
  fillBag(state, 'right', ['turnip', 'gold']);
  const { events } = play();
  assert.deepEqual(events, [{ kind: 'knockedOver', side: 'right', spilledItemCount: 2 }]);
  assert.equal(state.bots.left.square, at(5, 5));
  assert.equal(state.bots.right.square, at(5, 6));
  assert.deepEqual(state.bots.right.bag, []);
  assert.equal(state.bots.right.bagWeight, 0);
  assert.deepEqual(state.bots.left.bag, ['turnip']);
  assert.equal(itemCount(state), 2);
});

test('two bots that try to change places collide too', () => {
  const { state, play } = duel(always('goToCenter'), always('chaseRival'));
  state.bots.left.square = at(5, 4);
  state.bots.right.square = at(5, 5);
  fillBag(state, 'left', ['turnip']);
  assert.equal(play().events[0]?.kind, 'knockedOver');
  assert.equal(state.bots.left.square, at(5, 4));
  assert.equal(state.bots.right.square, at(5, 5));
});

test('a knocked over bot sits out its turns, and is then shielded for a while', () => {
  const { state, play } = duel(always('wait'), always('chaseRival'));
  state.bots.left.square = at(5, 5);
  state.bots.right.square = at(5, 6);
  fillBag(state, 'left', ['turnip']);
  const outcomes = Array.from(
    { length: 1 + bareSettings.stunTurns + bareSettings.shieldTurns },
    () => {
      const { events, decisions } = play();
      fillBag(state, 'left', ['turnip']);
      return { isHit: events.length > 0, wasStunned: decisions.left.wasStunned };
    },
  );
  assert.deepEqual(outcomes, [
    { isHit: true, wasStunned: false },
    { isHit: false, wasStunned: true },
    { isHit: false, wasStunned: true },
    { isHit: false, wasStunned: false },
    { isHit: false, wasStunned: false },
    { isHit: false, wasStunned: false },
    { isHit: false, wasStunned: false },
  ]);
  assert.equal(play().events[0]?.kind, 'knockedOver');
});

test('bots carrying the same weight pass each other, and one of them gets a contested square', () => {
  const passing = duel(always('goToCenter'), always('chaseRival'));
  passing.state.bots.left.square = at(5, 4);
  passing.state.bots.right.square = at(5, 5);
  assert.deepEqual(passing.play().events, []);
  assert.equal(passing.state.bots.left.square, at(5, 5));
  assert.equal(passing.state.bots.right.square, at(5, 4));

  const contesting = duel(always('goToCenter'), always('goToCenter'));
  contesting.state.bots.left.square = at(5, 4);
  contesting.state.bots.right.square = at(5, 6);
  assert.deepEqual(contesting.play().events, []);
  const { left, right } = contesting.state.bots;
  assert.equal([left, right].filter((bot) => bot.square === at(5, 5)).length, 1);
});

test('two bots never stand on one square', () => {
  const { state, play } = duel(always('chaseRival'), always('wait'));
  state.bots.left.square = at(5, 4);
  state.bots.right.square = at(5, 5);
  play();
  assert.equal(state.bots.left.square, at(5, 4));
});

test('a bot at home cannot be knocked over', () => {
  const { state, play } = duel(always('wait'), always('chaseRival'));
  state.bots.right.square = at(9, 2);
  for (let turn = 0; turn < 10; turn++) assert.deepEqual(play().events, []);
  assert.equal(state.bots.right.square, at(9, 2));
});

test('each turn says which rule fired, or that none did', () => {
  const { state, play } = duel(
    [...always('goToGold'), ...always('goToTurnip')],
    always('chaseRival'),
  );
  state.items[at(8, 1)] = 'turnip';
  const { decisions } = play();
  assert.deepEqual(decisions.left, { firedRuleIndex: 1, wasStunned: false });
  assert.deepEqual(decisions.right, { firedRuleIndex: null, wasStunned: false });
  assert.equal(state.turnsLeft, bareSettings.turnCount - 1);
});

test('what grows back comes in mirrored pairs, on squares nobody is using', () => {
  const settings = { ...bareSettings, regrowthPercentPerTurn: 100, goldPercentOfRegrowth: 50 };
  const { state, play } = duel(always('wait'), always('wait'), settings);
  for (let turn = 1; turn <= 20; turn++) {
    play();
    assert.equal(itemCount(state), turn * 2);
  }
  assert.deepEqual(state.items.toReversed(), state.items);
  assert.equal(state.items[state.bots.left.homeSquare], null);
});

test('growth stops when the field is full', () => {
  const settings = { ...bareSettings, regrowthPercentPerTurn: 100 };
  const { state, play } = duel(always('wait'), always('wait'), settings);
  for (let turn = 0; turn < 100; turn++) play();
  assert.equal(itemCount(state), 11 * 11 - 3);
});

test('nothing grows on a home, even while its bot is away', () => {
  const settings = { ...bareSettings, regrowthPercentPerTurn: 100 };
  const { state, play } = duel(always('wait'), always('wait'), settings);
  state.bots.left.square = at(5, 4);
  state.bots.right.square = at(5, 6);
  for (let turn = 0; turn < 100; turn++) play();
  assert.equal(state.items[state.bots.left.homeSquare], null);
  assert.equal(state.items[state.bots.right.homeSquare], null);
});

test('a bot picks nothing up while it is stunned', () => {
  const { state, play } = duel(always('wait'), always('chaseRival'));
  state.bots.left.square = at(5, 5);
  state.bots.right.square = at(5, 6);
  fillBag(state, 'left', ['gold', 'gold']);
  state.items[at(5, 5)] = 'gold';
  play();
  assert.deepEqual(state.bots.left.bag, []);
  assert.equal(state.items[at(5, 5)], 'gold');
});

test('a bag spills the same way for both sides, turned half round', () => {
  const spillOf = (side: 'left' | 'right') => {
    const other = side === 'left' ? 'right' : 'left';
    const bots = { [side]: always('wait'), [other]: always('chaseRival') };
    const { state, play } = duel(bots.left ?? [], bots.right ?? []);
    state.bots[side].square = side === 'left' ? at(4, 3) : at(6, 7);
    state.bots[other].square = side === 'left' ? at(4, 4) : at(6, 6);
    fillBag(state, side, ['turnip', 'gold']);
    play();
    return state.items;
  };
  assert.ok(spillOf('left').some((item) => item === 'gold'));
  assert.deepEqual(spillOf('right'), spillOf('left').toReversed());
});

test('chance gives a contested square to either side about as often', () => {
  let leftCount = 0;
  for (let seed = 0; seed < 400; seed++) {
    const { state, play } = duel(always('goToCenter'), always('goToCenter'), bareSettings, seed);
    state.bots.left.square = at(5, 4);
    state.bots.right.square = at(5, 6);
    play();
    if (state.bots.left.square === at(5, 5)) leftCount++;
  }
  assert.ok(leftCount > 150 && leftCount < 250, `left got it ${leftCount} times of 400`);
});

test('the share of gold in what grows back is the share the settings give', () => {
  const grownWith = (goldPercentOfRegrowth: number) => {
    const settings = { ...bareSettings, regrowthPercentPerTurn: 100, goldPercentOfRegrowth };
    const { state, play } = duel(always('wait'), always('wait'), settings);
    for (let turn = 0; turn < 10; turn++) play();
    return new Set(state.items.filter((item) => item !== null));
  };
  assert.deepEqual(grownWith(0), new Set(['turnip']));
  assert.deepEqual(grownWith(100), new Set(['gold']));
});

test('a bag never spills under the bot that knocked it over', () => {
  const { state, play } = duel(always('wait'), always('chaseRival'));
  state.bots.left.square = at(5, 5);
  state.bots.right.square = at(5, 6);
  fillBag(state, 'left', ['turnip', 'turnip', 'turnip', 'turnip']);
  assert.equal(play().events[0]?.kind, 'knockedOver');
  assert.deepEqual(state.bots.right.bag, []);
  assert.equal(state.items[at(5, 6)], null);
  assert.equal(itemCount(state), 4);
});

test('a bag never spills on the home of the bot that carried it', () => {
  const { state, play } = duel(always('wait'), always('chaseRival'));
  state.bots.left.square = at(9, 2);
  state.bots.right.square = at(9, 3);
  fillBag(state, 'left', ['turnip', 'turnip', 'turnip', 'turnip']);
  assert.equal(play().events[0]?.kind, 'knockedOver');
  assert.equal(state.items[state.bots.left.homeSquare], null);
  assert.equal(itemCount(state), 4);
});
