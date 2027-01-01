import type { Condition, Rule } from './rule.ts';
import { actionDefinition, checkDefinition, type Vocabulary } from './vocabulary.ts';

/** What a check looks at, alone: "the nearest gold". No two checks are called the same. */
export function describeCheck(vocabulary: Vocabulary, check: string): string {
  const { name, phrase } = checkDefinition(vocabulary, check);
  return name ?? phrase;
}

/** What a rule does, such as "go home". */
export function describeAction(vocabulary: Vocabulary, action: string): string {
  return actionDefinition(vocabulary, action).phrase;
}

/** A condition in plain English, such as "the nearest gold is within 4 steps". */
export function describeCondition(vocabulary: Vocabulary, condition: Condition): string {
  const { phrase, comparisons, numbers } = checkDefinition(vocabulary, condition.check);
  const words = [phrase];
  if (condition.comparison !== undefined) words.push(comparisons?.[condition.comparison] ?? '');
  if (condition.number !== undefined) {
    words.push(String(condition.number));
    if (numbers?.unit) words.push(condition.number === 1 ? numbers.unit.one : numbers.unit.many);
  }
  return words.join(' ');
}

/** A rule as a sentence, such as "If my bag holds at least 3, go home". */
export function describeRule(vocabulary: Vocabulary, rule: Rule): string {
  const action = describeAction(vocabulary, rule.action);
  const alwaysHolds = rule.conditions.every(
    ({ check }) => checkDefinition(vocabulary, check).comparisons === undefined,
  );
  if (alwaysHolds) return `Always ${action}`;
  const conditions = rule.conditions.map((condition) => describeCondition(vocabulary, condition));
  return `If ${conditions.join(` ${rule.join} `)}, ${action}`;
}
