import { describeAction, describeCondition, type Vocabulary } from '@firstmatch/shared';

import { alwaysFits, type DraftRule } from './draft.ts';
import type { RulePart } from './editing.ts';

/** One word or phrase of an open rule. What has a part is a button that opens its choices. */
export type SentenceWord = {
  readonly words: string;
  readonly part?: RulePart;
  /** A blank is still to be filled in, and "+ condition" adds something. */
  readonly look?: 'blank' | 'add';
};

export const BLANK_CHECK = 'pick what to check';
export const BLANK_ACTION = 'pick what to do';

/** How a rule begins. Every one after the first is read only when those above it were not followed. */
function opening(draft: DraftRule, isFirst: boolean, vocabulary: Vocabulary): string {
  const isAlways = alwaysFits(vocabulary, draft);
  if (isFirst) return isAlways ? '' : 'If';
  return isAlways ? 'Otherwise,' : 'Otherwise, if';
}

/** An open rule, word by word. */
export function wordsOf(
  draft: DraftRule,
  isFirst: boolean,
  canAdd: boolean,
  vocabulary: Vocabulary,
): SentenceWord[] {
  const isAlways = alwaysFits(vocabulary, draft);
  const conditions = draft.conditions.flatMap((condition, conditionIndex): SentenceWord[] => {
    const { phrase, comparisons, numbers } = vocabulary.checks[condition.check] ?? {};
    const { comparison, number } = condition;
    const unit = number === 1 ? numbers?.unit?.one : numbers?.unit?.many;
    const amount: RulePart = { kind: 'amount', conditionIndex };
    return [
      ...(conditionIndex > 0 ? [{ words: draft.join, part: { kind: 'join' } as const }] : []),
      { words: phrase ?? '', part: { kind: 'check', conditionIndex } },
      ...(comparison === undefined
        ? []
        : [{ words: comparisons?.[comparison] ?? '', part: amount }]),
      ...(number === undefined
        ? []
        : [{ words: unit === undefined ? `${number}` : `${number} ${unit}`, part: amount }]),
    ];
  });
  const begin = opening(draft, isFirst, vocabulary);
  const check = { kind: 'check', conditionIndex: draft.conditions.length } as const;
  return [
    ...(begin === '' ? [] : [{ words: begin }]),
    ...conditions,
    ...(draft.conditions.length === 0
      ? [{ words: BLANK_CHECK, part: check, look: 'blank' } as const]
      : []),
    ...(canAdd ? [{ words: '+ condition', part: check, look: 'add' } as const] : []),
    ...(isAlways ? [] : [{ words: 'then' }]),
    draft.action === null
      ? { words: BLANK_ACTION, part: { kind: 'action' }, look: 'blank' }
      : { words: describeAction(vocabulary, draft.action), part: { kind: 'action' } },
  ];
}

export type Sentence = {
  /** "Otherwise, " on every rule but the first. */
  readonly lead: string;
  readonly when: string;
  readonly then: string;
};

/** A closed rule as a sentence, in the parts that look different. */
export function sentenceOf(draft: DraftRule, isFirst: boolean, vocabulary: Vocabulary): Sentence {
  const lead = isFirst ? '' : 'Otherwise, ';
  const then = draft.action === null ? BLANK_ACTION : describeAction(vocabulary, draft.action);
  if (alwaysFits(vocabulary, draft)) return { lead, when: isFirst ? 'Always ' : 'always ', then };
  const conditions = draft.conditions
    .map((condition) => describeCondition(vocabulary, condition))
    .join(` ${draft.join} `);
  return {
    lead,
    when: `${isFirst ? 'If' : 'if'} ${conditions === '' ? BLANK_CHECK : conditions}, `,
    then,
  };
}
