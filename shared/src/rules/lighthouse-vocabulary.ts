import type { Vocabulary } from './vocabulary.ts';

/** A made-up kind of challenge, so that the grammar's tests lean on no real one. */
export const lighthouseVocabulary: Vocabulary = {
  kind: 'lighthouse',
  letter: 'L',
  checks: {
    always: { letter: 'A', phrase: 'always' },
    ship: {
      letter: 'S',
      phrase: 'the nearest ship',
      comparisons: { atMost: 'is within', moreThan: 'is not within' },
      numbers: { minimum: 1, maximum: 12, step: 1, unit: { one: 'mile', many: 'miles' } },
    },
    oil: {
      letter: 'O',
      phrase: 'my oil',
      comparisons: { atLeast: 'is at least', lessThan: 'is under', exactly: 'is exactly' },
      numbers: { minimum: 0, maximum: 100, step: 5 },
    },
    tide: {
      letter: 'T',
      phrase: 'the tide',
      comparisons: { lessThan: 'is going out', moreThan: 'is coming in' },
    },
  },
  actions: {
    shine: { letter: 'S', phrase: 'shine the lamp' },
    refill: { letter: 'R', phrase: 'refill the lamp' },
    sleep: { letter: 'Z', phrase: 'sleep' },
  },
};
