import type { Bot, Comparison, Condition, Rule } from './rule.ts';

/** What a check finds: a number, or nothing there to measure, which is farther than any number. */
export type Reading = number | 'nothing';

/** What a bot sees and could do at the moment it reads its rules. Each world supplies its own. */
export type Situation<Move> = {
  read: (check: string) => Reading;
  /** The move that carries the action out, or null when it cannot be done now. */
  plan: (action: string) => Move | null;
};

export type FollowedRule<Move> = { readonly ruleIndex: number; readonly move: Move };

/** Whether what a check finds compares so with a number. */
export function isMatch(reading: Reading, comparison: Comparison, number: number): boolean {
  const amount = reading === 'nothing' ? Number.POSITIVE_INFINITY : reading;
  switch (comparison) {
    case 'atMost':
      return amount <= number;
    case 'moreThan':
      return amount > number;
    case 'atLeast':
      return amount >= number;
    case 'lessThan':
      return amount < number;
    case 'exactly':
      return amount === number;
  }
}

export function holds<Move>(
  { check, comparison, number = 0 }: Condition,
  situation: Situation<Move>,
): boolean {
  return comparison === undefined || isMatch(situation.read(check), comparison, number);
}

export function fits<Move>({ join, conditions }: Rule, situation: Situation<Move>): boolean {
  const isHeld = (condition: Condition) => holds(condition, situation);
  return join === 'or' ? conditions.some(isHeld) : conditions.every(isHeld);
}

/** Finds the first rule that fits and can be done, or null when there is none. */
export function followRules<Move>(bot: Bot, situation: Situation<Move>): FollowedRule<Move> | null {
  for (const [ruleIndex, rule] of bot.entries()) {
    if (!fits(rule, situation)) continue;
    const move = situation.plan(rule.action);
    if (move !== null) return { ruleIndex, move };
  }
  return null;
}
