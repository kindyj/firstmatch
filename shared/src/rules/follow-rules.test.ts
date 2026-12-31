import assert from 'node:assert/strict';
import { test } from 'node:test';
import { followRules, type Reading, type Situation } from './follow-rules.ts';
import type { Bot, Comparison, Condition } from './rule.ts';

const always: Condition = { check: 'always' };

function situation(
  readings: Record<string, Reading>,
  possibleActions: string[] = ['shine', 'refill', 'sleep'],
): Situation<string> {
  return {
    read: (check) => readings[check] ?? 'nothing',
    plan: (action) => (possibleActions.includes(action) ? `${action} planned` : null),
  };
}

test('the first rule whose conditions hold is the one followed', () => {
  const bot: Bot = [
    {
      join: 'and',
      conditions: [{ check: 'oil', comparison: 'lessThan', number: 10 }],
      action: 'refill',
    },
    {
      join: 'and',
      conditions: [{ check: 'ship', comparison: 'atMost', number: 4 }],
      action: 'shine',
    },
    { join: 'and', conditions: [always], action: 'sleep' },
  ];
  assert.deepEqual(followRules(bot, situation({ oil: 5, ship: 2 })), {
    ruleIndex: 0,
    move: 'refill planned',
  });
  assert.deepEqual(followRules(bot, situation({ oil: 50, ship: 2 })), {
    ruleIndex: 1,
    move: 'shine planned',
  });
  assert.deepEqual(followRules(bot, situation({ oil: 50, ship: 9 })), {
    ruleIndex: 2,
    move: 'sleep planned',
  });
});

test('a rule whose action cannot be done falls through to the next one that fits', () => {
  const bot: Bot = [
    { join: 'and', conditions: [always], action: 'shine' },
    {
      join: 'and',
      conditions: [{ check: 'oil', comparison: 'atLeast', number: 90 }],
      action: 'refill',
    },
    { join: 'and', conditions: [always], action: 'sleep' },
  ];
  assert.deepEqual(followRules(bot, situation({ oil: 5 }, ['refill', 'sleep'])), {
    ruleIndex: 2,
    move: 'sleep planned',
  });
});

test('no rule is followed when none fits or none can be done', () => {
  const bot: Bot = [{ join: 'and', conditions: [always], action: 'shine' }];
  assert.equal(followRules(bot, situation({}, [])), null);
  assert.equal(
    followRules(
      [
        {
          join: 'and',
          conditions: [{ check: 'oil', comparison: 'exactly', number: 5 }],
          action: 'sleep',
        },
      ],
      situation({ oil: 6 }),
    ),
    null,
  );
});

test('"and" needs every condition and "or" needs one', () => {
  const conditions: Condition[] = [
    { check: 'oil', comparison: 'atLeast', number: 50 },
    { check: 'ship', comparison: 'atMost', number: 3 },
  ];
  const isFollowed = (join: 'and' | 'or', readings: Record<string, Reading>) =>
    followRules([{ join, conditions, action: 'sleep' }], situation(readings)) !== null;
  assert.equal(isFollowed('and', { oil: 50, ship: 3 }), true);
  assert.equal(isFollowed('and', { oil: 50, ship: 4 }), false);
  assert.equal(isFollowed('or', { oil: 50, ship: 4 }), true);
  assert.equal(isFollowed('or', { oil: 49, ship: 4 }), false);
});

test('each comparison at, below and above its number', () => {
  const expected: Record<
    Comparison,
    [below: boolean, at: boolean, above: boolean, nothing: boolean]
  > = {
    atMost: [true, true, false, false],
    moreThan: [false, false, true, true],
    atLeast: [false, true, true, true],
    lessThan: [true, false, false, false],
    exactly: [false, true, false, false],
  };
  for (const [comparison, outcomes] of Object.entries(expected)) {
    const bot: Bot = [
      {
        join: 'and',
        conditions: [{ check: 'oil', comparison: comparison as Comparison, number: 5 }],
        action: 'sleep',
      },
    ];
    const readings: Reading[] = [4, 5, 6, 'nothing'];
    assert.deepEqual(
      readings.map((oil) => followRules(bot, situation({ oil })) !== null),
      outcomes,
      comparison,
    );
  }
});

test('a comparison without a number compares with zero', () => {
  const bot: Bot = [
    { join: 'and', conditions: [{ check: 'tide', comparison: 'lessThan' }], action: 'sleep' },
  ];
  assert.notEqual(followRules(bot, situation({ tide: -1 })), null);
  assert.equal(followRules(bot, situation({ tide: 0 })), null);
});

test('rules after the one followed are never read', () => {
  const checksRead: string[] = [];
  const bot: Bot = [
    { join: 'and', conditions: [always], action: 'sleep' },
    {
      join: 'and',
      conditions: [{ check: 'oil', comparison: 'exactly', number: 5 }],
      action: 'sleep',
    },
  ];
  followRules(bot, {
    read: (check) => {
      checksRead.push(check);
      return 5;
    },
    plan: () => 'planned',
  });
  assert.deepEqual(checksRead, []);
});
