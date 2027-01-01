import assert from 'node:assert/strict';
import { test } from 'node:test';

import { groupLost, type LostMatch } from './lost-matches.ts';

const lost = (
  matchIndex: number,
  gap: number,
  firedRuleIndex: number | null,
  wasStunned = false,
): LostMatch => ({ matchIndex, gap, deciding: { firedRuleIndex, wasStunned } });

test('lost matches are counted by the rule that fired, each with its worst', () => {
  assert.deepEqual(
    groupLost([
      lost(1, 2, 3),
      lost(4, 9, 0),
      lost(5, 11, 3),
      lost(6, 1, null),
      lost(8, 3, null, true),
    ]),
    [
      { by: 0, matchCount: 1, worstMatchIndex: 4 },
      { by: 3, matchCount: 2, worstMatchIndex: 5 },
      { by: 'noRule', matchCount: 1, worstMatchIndex: 6 },
      { by: 'stunned', matchCount: 1, worstMatchIndex: 8 },
    ],
  );
});

test('nothing lost is no group', () => {
  assert.deepEqual(groupLost([]), []);
});
