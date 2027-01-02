import {
  offeredNumbers,
  type Bot,
  type BotLimits,
  type Comparison,
  type Condition,
  type Rule,
  type Vocabulary,
} from '@firstmatch/shared';

/**
 * A rule as it stands on the screen. It is unfinished while it checks nothing or does nothing, and
 * is then not part of the bot.
 */
export type DraftRule = {
  /** Tells the rules on the screen apart while they move. */
  readonly id: number;
  readonly join: Rule['join'];
  readonly conditions: readonly Condition[];
  readonly action: string | null;
};
export type Drafts = readonly DraftRule[];

const isAlways = (vocabulary: Vocabulary, { check }: Condition) =>
  vocabulary.checks[check]?.comparisons === undefined;

export const alwaysFits = (vocabulary: Vocabulary, { conditions }: DraftRule) =>
  conditions.length > 0 && conditions.every((one) => isAlways(vocabulary, one));

export function draftsOf(bot: Bot): Drafts {
  return bot.map((rule, index) => ({ id: index + 1, ...rule }));
}

/** The rule a draft has become, or null while it is unfinished. */
export function finishedRule({ join, conditions, action }: DraftRule): Rule | null {
  return conditions.length === 0 || action === null ? null : { join, conditions, action };
}

/** The bot the drafts make: the finished ones, in their order. */
export function botOf(drafts: Drafts): Bot {
  return drafts.flatMap((draft) => finishedRule(draft) ?? []);
}

/** Two bots are the same when they hold the same rules in the same order. */
export function isSameBot(one: Bot, other: Bot): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

/**
 * Adds a rule with nothing in it and says which it is. It goes last, but above a last rule that
 * always fits, since the bot would seldom read past that one.
 */
export function addBlank(drafts: Drafts, vocabulary: Vocabulary): { drafts: Drafts; id: number } {
  const last = drafts.at(-1);
  const index =
    last !== undefined && alwaysFits(vocabulary, last) ? drafts.length - 1 : drafts.length;
  const id = Math.max(0, ...drafts.map((draft) => draft.id)) + 1;
  const blank: DraftRule = { id, join: 'and', conditions: [], action: null };
  return { drafts: drafts.toSpliced(index, 0, blank), id };
}

export function deleteDraft(drafts: Drafts, id: number): Drafts {
  return drafts.filter((draft) => draft.id !== id);
}

export function replaceDraft(drafts: Drafts, changed: DraftRule): Drafts {
  return drafts.map((draft) => (draft.id === changed.id ? changed : draft));
}

/** Puts a rule at a place in the list, counted from 0, or at the end nearest to it. */
export function moveDraft(drafts: Drafts, id: number, toIndex: number): Drafts {
  const moved = drafts.find((draft) => draft.id === id);
  if (moved === undefined) return drafts;
  const others = deleteDraft(drafts, id);
  return others.toSpliced(Math.max(0, Math.min(toIndex, others.length)), 0, moved);
}

export function comparisonsOf(vocabulary: Vocabulary, check: string): Comparison[] {
  return Object.keys(vocabulary.checks[check]?.comparisons ?? {}) as Comparison[];
}

/** The numbers on offer for a check and a comparison. None for a check that takes no number. */
export function numbersFor(
  vocabulary: Vocabulary,
  check: string,
  comparison: Comparison | undefined,
): number[] {
  const choice = vocabulary.checks[check]?.numbers;
  return choice === undefined || comparison === undefined ? [] : offeredNumbers(choice, comparison);
}

/** A condition to begin with: the first comparison and, of the numbers, one a third of the way. */
export function defaultCondition(vocabulary: Vocabulary, check: string): Condition {
  const [comparison] = comparisonsOf(vocabulary, check);
  const numbers = numbersFor(vocabulary, check, comparison);
  const number = numbers[Math.floor(numbers.length / 3)];
  return {
    check,
    ...(comparison !== undefined && { comparison }),
    ...(number !== undefined && { number }),
  };
}

export function canAddCondition({ conditions }: DraftRule, limits: BotLimits): boolean {
  return (
    conditions.length > 0 &&
    conditions.length < limits.maxConditionsPerRule &&
    !conditions.some((condition) => isAlways(limits.vocabulary, condition))
  );
}

/**
 * Sets what a condition checks. The place after the last one adds a condition. The comparison and
 * the number stay where they still have a meaning.
 */
export function setCheck(
  draft: DraftRule,
  conditionIndex: number,
  check: string,
  vocabulary: Vocabulary,
): DraftRule {
  const current = draft.conditions[conditionIndex];
  const { comparison, number } = current ?? {};
  const isKept =
    comparison !== undefined &&
    number !== undefined &&
    comparisonsOf(vocabulary, check).includes(comparison) &&
    numbersFor(vocabulary, check, comparison).includes(number);
  const condition = isKept ? { check, comparison, number } : defaultCondition(vocabulary, check);
  return { ...draft, conditions: draft.conditions.toSpliced(conditionIndex, 1, condition) };
}

/** Sets how a condition compares. A number not on offer with it gives way to the nearest one. */
export function setComparison(
  draft: DraftRule,
  conditionIndex: number,
  comparison: Comparison,
  vocabulary: Vocabulary,
): DraftRule {
  return changeCondition(draft, conditionIndex, (condition) => {
    const { check, number } = condition;
    if (number === undefined) return { ...condition, comparison };
    const distanceTo = (offered: number) => Math.abs(offered - number);
    const [nearest = number] = [...numbersFor(vocabulary, check, comparison)].sort(
      (one, other) => distanceTo(one) - distanceTo(other),
    );
    return { ...condition, comparison, number: nearest };
  });
}

export function setNumber(draft: DraftRule, conditionIndex: number, number: number): DraftRule {
  return changeCondition(draft, conditionIndex, (condition) => ({ ...condition, number }));
}

function changeCondition(
  draft: DraftRule,
  conditionIndex: number,
  change: (condition: Condition) => Condition,
): DraftRule {
  const conditions = draft.conditions.map((condition, index) =>
    index === conditionIndex ? change(condition) : condition,
  );
  return { ...draft, conditions };
}

export function deleteCondition(draft: DraftRule, conditionIndex: number): DraftRule {
  if (draft.conditions.length === 1) return draft;
  const conditions = draft.conditions.toSpliced(conditionIndex, 1);
  // A condition alone is joined to nothing. One spelling of it keeps one code for one bot.
  return { ...draft, join: conditions.length === 1 ? 'and' : draft.join, conditions };
}

/** The checks one of the rule's conditions may have. "Always" stands alone in its rule. */
export function offersOf(
  { conditions }: DraftRule,
  conditionIndex: number,
  vocabulary: Vocabulary,
): string[] {
  const isAlone = conditions.every((_, index) => index === conditionIndex);
  return Object.keys(vocabulary.checks).filter(
    (check) => isAlone || !isAlways(vocabulary, { check }),
  );
}
