import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Bot, Rule } from '@firstmatch/shared';

import { ruleToOpen } from './rule-to-open.ts';

const rule = (action: string): Rule => ({
  join: 'and',
  conditions: [{ check: 'always' }],
  action,
});
const watched: Bot = [rule('goHome'), rule('wait')];

test('the rule that fired is opened where it stands in the list now', () => {
  assert.equal(ruleToOpen(watched, 2, watched), 2);
  assert.equal(ruleToOpen(watched, 2, [rule('goToGold'), ...watched]), 3);
});

test('no rule is opened when none fired, or when the one that did is gone', () => {
  assert.equal(ruleToOpen(watched, null, watched), null);
  assert.equal(ruleToOpen(watched, 2, [rule('goHome')]), null);
});
