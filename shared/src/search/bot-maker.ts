import type { Random } from '../random/index.ts';
import {
  type Bot,
  type BotLimits,
  checkDefinition,
  type Comparison,
  type Condition,
  numbersOf,
  type Rule,
} from '../rules/index.ts';

/** Makes legal bots at random from any vocabulary, for a search to choose among. */
export type BotMaker = {
  invent: () => Bot;
  /** The same bot with one or two things about it different. */
  change: (bot: Bot) => Bot;
  /** The top of one bot's list and the bottom of another's. */
  cross: (first: Bot, second: Bot) => Bot;
};

const INVENTED_RULES = { fewest: 2, most: 5 };
const EXTRA_CONDITION_PERCENT = 35;
const SECOND_CHANGE_PERCENT = 40;
const NUDGE_PERCENT = 70;

export function createBotMaker(limits: BotLimits, random: Random): BotMaker {
  const { vocabulary, maxRules, maxConditionsPerRule } = limits;
  const checks = Object.keys(vocabulary.checks);
  const actions = Object.keys(vocabulary.actions);
  const alwaysHolds = (check: string) =>
    checkDefinition(vocabulary, check).comparisons === undefined;
  const joinableChecks = checks.filter((check) => !alwaysHolds(check));

  function inventCondition(fromChecks: readonly string[]): Condition {
    const check = random.pick(fromChecks);
    const { comparisons, numbers } = checkDefinition(vocabulary, check);
    if (comparisons === undefined) return { check };
    const comparison = random.pick(Object.keys(comparisons) as Comparison[]);
    if (numbers === undefined) return { check, comparison };
    return { check, comparison, number: random.pick(numbersOf(numbers)) };
  }

  function inventRule(): Rule {
    const conditions = [inventCondition(checks)];
    const canHoldMore = () =>
      conditions.length < maxConditionsPerRule &&
      !conditions.some(({ check }) => alwaysHolds(check));
    while (joinableChecks.length > 0 && canHoldMore() && random.isHit(EXTRA_CONDITION_PERCENT)) {
      conditions.push(inventCondition(joinableChecks));
    }
    return { join: random.isHit(80) ? 'and' : 'or', conditions, action: random.pick(actions) };
  }

  function invent(): Bot {
    const { fewest, most } = INVENTED_RULES;
    const ruleCount = Math.min(maxRules, fewest + random.nextBelow(most - fewest + 1));
    return Array.from({ length: ruleCount }, inventRule);
  }

  function changeNumber(condition: Condition): Condition {
    const { numbers } = checkDefinition(vocabulary, condition.check);
    if (numbers === undefined || condition.number === undefined) return condition;
    if (!random.isHit(NUDGE_PERCENT)) {
      return { ...condition, number: random.pick(numbersOf(numbers)) };
    }
    const nudged = condition.number + random.pick([-numbers.step, numbers.step]);
    const number = Math.min(numbers.maximum, Math.max(numbers.minimum, nudged));
    return { ...condition, number };
  }

  function changeConditions(rule: Rule): Rule {
    const index = random.nextBelow(rule.conditions.length);
    const isAlone = rule.conditions.length === 1;
    const canAdd =
      rule.conditions.length < maxConditionsPerRule &&
      joinableChecks.length > 0 &&
      !rule.conditions.some(({ check }) => alwaysHolds(check));
    const replaceWith = (condition: Condition) => rule.conditions.with(index, condition);
    switch (random.nextBelow(5)) {
      case 0:
        if (!canAdd) break;
        return { ...rule, conditions: [...rule.conditions, inventCondition(joinableChecks)] };
      case 1:
        if (isAlone) break;
        return { ...rule, conditions: rule.conditions.toSpliced(index, 1) };
      case 2:
        return {
          ...rule,
          conditions: replaceWith(inventCondition(isAlone ? checks : joinableChecks)),
        };
    }
    const condition = rule.conditions[index];
    return condition ? { ...rule, conditions: replaceWith(changeNumber(condition)) } : rule;
  }

  function changeRule(rule: Rule): Rule {
    switch (random.nextBelow(6)) {
      case 0:
        return { ...rule, action: random.pick(actions) };
      case 1:
        return { ...rule, join: rule.join === 'and' ? 'or' : 'and' };
      default:
        return changeConditions(rule);
    }
  }

  function changeOnce(bot: Bot): Bot {
    const index = random.nextBelow(bot.length);
    const rule = bot[index];
    if (rule === undefined) return invent();
    switch (random.nextBelow(8)) {
      case 0:
        return bot.length < maxRules ? bot.toSpliced(index, 0, inventRule()) : bot;
      case 1:
        return bot.length > 1 ? bot.toSpliced(index, 1) : bot;
      case 2:
        return bot.toSpliced(index, 1).toSpliced(random.nextBelow(bot.length), 0, rule);
      case 3:
        return bot.with(index, inventRule());
      default:
        return bot.with(index, changeRule(rule));
    }
  }

  function change(bot: Bot): Bot {
    const changed = changeOnce(bot);
    return random.isHit(SECOND_CHANGE_PERCENT) ? changeOnce(changed) : changed;
  }

  function cross(first: Bot, second: Bot): Bot {
    const top = first.slice(0, 1 + random.nextBelow(first.length));
    return [...top, ...second.slice(random.nextBelow(second.length))].slice(0, maxRules);
  }

  return { invent, change, cross };
}
