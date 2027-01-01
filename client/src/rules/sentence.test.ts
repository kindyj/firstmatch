import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createDuelVocabulary, defaultDuelChallenge, describeRule } from '@firstmatch/shared';

import { finishedRule, type DraftRule } from './draft.ts';
import { sentenceOf, wordsOf } from './sentence.ts';

const vocabulary = createDuelVocabulary(defaultDuelChallenge.settings);
const draft: DraftRule = {
  id: 1,
  join: 'or',
  conditions: [
    { check: 'rival', comparison: 'atMost', number: 1 },
    { check: 'bagsCompared', comparison: 'moreThan' },
  ],
  action: 'goHome',
};
const always: DraftRule = { id: 2, join: 'and', conditions: [{ check: 'always' }], action: 'wait' };
const blank: DraftRule = { id: 3, join: 'and', conditions: [], action: null };
const said = (one: DraftRule, isFirst: boolean) => {
  const { lead, when, then } = sentenceOf(one, isFirst, vocabulary);
  return lead + when + then;
};

test('the first rule reads as the engine describes it, and every later one begins "Otherwise"', () => {
  for (const one of [draft, always]) {
    const rule = finishedRule(one);
    assert.ok(rule);
    const sentence = describeRule(vocabulary, rule);
    assert.equal(said(one, true), sentence);
    assert.equal(said(one, false), `Otherwise, ${sentence[0]?.toLowerCase()}${sentence.slice(1)}`);
  }
});

test('an open rule is the same sentence in words that can be pressed', () => {
  const words = wordsOf(draft, false, true, vocabulary);
  assert.deepEqual(
    words.map((word) => word.words),
    [
      'Otherwise, if',
      'the rival',
      'is within',
      '1 step',
      'or',
      'my bag',
      "is heavier than the rival's",
      '+ condition',
      'then',
      'go home',
    ],
  );
  assert.deepEqual(words[3]?.part, { kind: 'amount', conditionIndex: 0 });
  assert.deepEqual(words[7]?.part, { kind: 'check', conditionIndex: 2 });
  assert.equal(words[8]?.part, undefined);
});

test('a blank rule has two blanks', () => {
  const blanks = wordsOf(blank, true, false, vocabulary).filter(({ look }) => look === 'blank');
  assert.deepEqual(
    blanks.map(({ part }) => part?.kind),
    ['check', 'action'],
  );
  assert.equal(said(blank, true), 'If pick what to check, pick what to do');
});

test('a rule that always fits has no "if" and no "then"', () => {
  assert.deepEqual(
    wordsOf(always, true, false, vocabulary).map(({ words }) => words),
    ['always', 'wait'],
  );
});
