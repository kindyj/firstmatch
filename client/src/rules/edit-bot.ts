import {
  describeCheck,
  numbersOf,
  type Bot,
  type BotLimits,
  type Comparison,
  type Condition,
  type Rule,
  type Vocabulary,
} from '@firstmatch/shared';

const isAlways = (vocabulary: Vocabulary, { check }: Condition) =>
  vocabulary.checks[check]?.comparisons === undefined;

export function comparisonsOf(vocabulary: Vocabulary, check: string): Comparison[] {
  return Object.keys(vocabulary.checks[check]?.comparisons ?? {}) as Comparison[];
}

/** Every number a check may be compared with. None for a check that takes no number. */
export function numbersFor(vocabulary: Vocabulary, check: string): number[] {
  const choice = vocabulary.checks[check]?.numbers;
  return choice === undefined ? [] : numbersOf(choice);
}

/** A condition to begin with: the first comparison and, of the numbers, one a third of the way. */
export function defaultCondition(vocabulary: Vocabulary, check: string): Condition {
  const [comparison] = comparisonsOf(vocabulary, check);
  const numbers = numbersFor(vocabulary, check);
  const number = numbers[Math.floor(numbers.length / 3)];
  return {
    check,
    ...(comparison !== undefined && { comparison }),
    ...(number !== undefined && { number }),
  };
}

/** A condition to add: the first check that says something and is not among those used already. */
function newCondition(vocabulary: Vocabulary, used: readonly Condition[] = []): Condition {
  const all = Object.keys(vocabulary.checks);
  const checks = all.filter((id) => !isAlways(vocabulary, { check: id }));
  const isUsed = (id: string) => used.some(({ check }) => check === id);
  const check = checks.find((id) => !isUsed(id)) ?? checks[0] ?? all[0];
  if (check === undefined) throw new Error('The vocabulary has no checks.');
  return defaultCondition(vocabulary, check);
}

/**
 * Adds a rule and says where. It goes last, but above a last rule that always fits, since the bot
 * would seldom read past that one.
 */
export function addRule(bot: Bot, { vocabulary }: BotLimits): { bot: Bot; ruleIndex: number } {
  const last = bot.at(-1);
  const isLastAlways = last?.conditions.every((one) => isAlways(vocabulary, one)) ?? false;
  const ruleIndex = isLastAlways ? bot.length - 1 : bot.length;
  const action = 'goHome' in vocabulary.actions ? 'goHome' : Object.keys(vocabulary.actions)[0];
  if (action === undefined) throw new Error('The vocabulary has no actions.');
  const rule: Rule = { join: 'and', conditions: [newCondition(vocabulary)], action };
  return { bot: [...bot.slice(0, ruleIndex), rule, ...bot.slice(ruleIndex)], ruleIndex };
}

export function deleteRule(bot: Bot, ruleIndex: number): Bot {
  return bot.filter((_, index) => index !== ruleIndex);
}

export function replaceRule(bot: Bot, ruleIndex: number, rule: Rule): Bot {
  return bot.map((current, index) => (index === ruleIndex ? rule : current));
}

export function moveRule(bot: Bot, ruleIndex: number, direction: 'up' | 'down'): Bot {
  const otherIndex = direction === 'up' ? ruleIndex - 1 : ruleIndex + 1;
  const rule = bot[ruleIndex];
  const other = bot[otherIndex];
  if (rule === undefined || other === undefined) return bot;
  return replaceRule(replaceRule(bot, ruleIndex, other), otherIndex, rule);
}

export function canAddCondition(rule: Rule, limits: BotLimits): boolean {
  return (
    rule.conditions.length < limits.maxConditionsPerRule &&
    !rule.conditions.some((condition) => isAlways(limits.vocabulary, condition))
  );
}

export function addCondition(rule: Rule, limits: BotLimits): Rule {
  if (!canAddCondition(rule, limits)) return rule;
  return {
    ...rule,
    conditions: [...rule.conditions, newCondition(limits.vocabulary, rule.conditions)],
  };
}

export function deleteCondition(rule: Rule, conditionIndex: number): Rule {
  if (rule.conditions.length === 1) return rule;
  const conditions = rule.conditions.filter((_, index) => index !== conditionIndex);
  // A condition alone is joined to nothing. One spelling of it keeps one code for one bot.
  return { ...rule, join: conditions.length === 1 ? 'and' : rule.join, conditions };
}

/** The checks one of the rule's conditions may have. "Always" stands alone in its rule. */
export function offersOf(rule: Rule, vocabulary: Vocabulary): string[] {
  const isAlone = rule.conditions.length === 1;
  return Object.keys(vocabulary.checks).filter(
    (check) => isAlone || !isAlways(vocabulary, { check }),
  );
}

/** Those checks by name alone: choosing one keeps the comparison and number, so no list says them. */
export function checkOptions(rule: Rule, vocabulary: Vocabulary) {
  return offersOf(rule, vocabulary).map((id) => ({ id, label: describeCheck(vocabulary, id) }));
}

function changeCondition(
  rule: Rule,
  conditionIndex: number,
  change: (condition: Condition) => Condition,
): Rule {
  const conditions = rule.conditions.map((condition, index) =>
    index === conditionIndex ? change(condition) : condition,
  );
  return { ...rule, conditions };
}

export function setCheck(
  rule: Rule,
  conditionIndex: number,
  check: string,
  vocabulary: Vocabulary,
): Rule {
  return changeCondition(rule, conditionIndex, ({ comparison, number }) => {
    const isKept =
      comparison !== undefined &&
      number !== undefined &&
      comparisonsOf(vocabulary, check).includes(comparison) &&
      numbersFor(vocabulary, check).includes(number);
    return isKept ? { check, comparison, number } : defaultCondition(vocabulary, check);
  });
}

export function setComparison(rule: Rule, conditionIndex: number, comparison: Comparison): Rule {
  return changeCondition(rule, conditionIndex, (condition) => ({ ...condition, comparison }));
}

export function setNumber(rule: Rule, conditionIndex: number, number: number): Rule {
  return changeCondition(rule, conditionIndex, (condition) => ({ ...condition, number }));
}
