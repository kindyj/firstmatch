import { isMatch } from './follow-rules.ts';
import type { Comparison } from './rule.ts';

/** The numbers a condition may hold: from the minimum to the maximum, a step apart. */
export type NumberChoice = {
  readonly minimum: number;
  readonly maximum: number;
  readonly step: number;
  /** The least the check can ever find, where there is one. */
  readonly leastReading?: number;
  readonly unit?: { readonly one: string; readonly many: string };
};

export type CheckDefinition = {
  /** Stands for the check in a bot code. Never changed, or codes already shared would break. */
  readonly letter: string;
  readonly phrase: string;
  /** What a list calls the check, where its phrase alone is also another check's. */
  readonly name?: string;
  /** The comparisons on offer, each with its words. A check with none always holds. */
  readonly comparisons?: Readonly<Partial<Record<Comparison, string>>>;
  readonly numbers?: NumberChoice;
};

export type ActionDefinition = { readonly letter: string; readonly phrase: string };

/** What a kind of challenge lets a rule say. */
export type Vocabulary = {
  readonly kind: string;
  /** Starts every bot code of this kind of challenge. */
  readonly letter: string;
  readonly checks: Readonly<Record<string, CheckDefinition>>;
  readonly actions: Readonly<Record<string, ActionDefinition>>;
};

function definitionOf<Definition>(
  definitions: Readonly<Record<string, Definition>>,
  id: string,
): Definition {
  const definition = Object.hasOwn(definitions, id) ? definitions[id] : undefined;
  if (definition === undefined) throw new Error(`The vocabulary has no "${id}".`);
  return definition;
}

export function checkDefinition(vocabulary: Vocabulary, check: string): CheckDefinition {
  return definitionOf(vocabulary.checks, check);
}

export function actionDefinition(vocabulary: Vocabulary, action: string): ActionDefinition {
  return definitionOf(vocabulary.actions, action);
}

/** Every number a condition may hold, for a picker to offer. */
export function numbersOf({ minimum, maximum, step }: NumberChoice): number[] {
  const count = Math.floor((maximum - minimum) / step) + 1;
  return Array.from({ length: count }, (_, index) => minimum + index * step);
}

/**
 * The numbers worth offering with a comparison: not those that always or never fit, such as a bag
 * that holds less than 0. A bot that already has one of them is still legal.
 */
export function offeredNumbers(choice: NumberChoice, comparison: Comparison): number[] {
  const { leastReading } = choice;
  const numbers = numbersOf(choice);
  if (leastReading === undefined) return numbers;
  return numbers.filter(
    (number) =>
      isMatch(leastReading, comparison, number) !==
        isMatch(Number.POSITIVE_INFINITY, comparison, number) || comparison === 'exactly',
  );
}

/** The same vocabulary with only some checks, for a player who has not unlocked the rest. */
export function restrictVocabulary(vocabulary: Vocabulary, checks: readonly string[]): Vocabulary {
  return {
    ...vocabulary,
    checks: Object.fromEntries(checks.map((check) => [check, checkDefinition(vocabulary, check)])),
  };
}
