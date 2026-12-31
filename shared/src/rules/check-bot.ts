import { z } from 'zod';
import type { Bot, Comparison, Condition } from './rule.ts';
import type { CheckDefinition, NumberChoice, Vocabulary } from './vocabulary.ts';

/** What a challenge, or a player's progress, allows a bot to be made of. */
export type BotLimits = {
  readonly vocabulary: Vocabulary;
  readonly maxRules: number;
  readonly maxConditionsPerRule: number;
};

export type BotVerdict =
  | { readonly isAccepted: true; readonly bot: Bot }
  | { readonly isAccepted: false; readonly problems: readonly string[] };

function numberSchema({ minimum, maximum, step }: NumberChoice) {
  return z
    .int()
    .min(minimum)
    .max(maximum)
    .refine((number) => (number - minimum) % step === 0, `The number goes up in steps of ${step}`);
}

function conditionSchema(check: string, { comparisons, numbers }: CheckDefinition) {
  const name = z.literal(check);
  if (comparisons === undefined) return z.strictObject({ check: name });
  const comparison = z.enum(Object.keys(comparisons) as Comparison[]);
  return numbers === undefined
    ? z.strictObject({ check: name, comparison })
    : z.strictObject({ check: name, comparison, number: numberSchema(numbers) });
}

function anyConditionSchema(vocabulary: Vocabulary): z.ZodType<Condition> {
  const [first, ...others] = Object.entries(vocabulary.checks).map(([check, definition]) =>
    conditionSchema(check, definition),
  );
  if (first === undefined) throw new Error('The vocabulary has no checks.');
  return z.discriminatedUnion('check', [first, ...others], {
    error: ({ code }) => (code === 'invalid_union' ? 'There is no such condition' : undefined),
  });
}

/** The schema of a legal bot. It lets through nothing the vocabulary and the limits do not name. */
export function createBotSchema(limits: BotLimits): z.ZodType<Bot> {
  const { vocabulary, maxRules, maxConditionsPerRule } = limits;
  const alwaysHolds = ({ check }: Condition) => vocabulary.checks[check]?.comparisons === undefined;

  const rule = z
    .strictObject({
      join: z.enum(['and', 'or']),
      conditions: z.array(anyConditionSchema(vocabulary)).min(1).max(maxConditionsPerRule),
      action: z.enum(Object.keys(vocabulary.actions)),
    })
    .refine(
      ({ conditions }) => conditions.length === 1 || !conditions.some(alwaysHolds),
      'A condition that always holds stands alone in its rule',
    );
  return z.array(rule).min(1).max(maxRules);
}

/** A message can repeat what was sent, such as every unknown key, so it is cut here. */
const LONGEST_MESSAGE_CHARACTERS = 200;

function shorten(message: string): string {
  return message.length <= LONGEST_MESSAGE_CHARACTERS
    ? message
    : `${message.slice(0, LONGEST_MESSAGE_CHARACTERS)}…`;
}

function describeIssue(issue: z.core.$ZodIssue): string {
  const message = shorten(issue.message);
  const [ruleIndex, part, conditionIndex] = issue.path;
  if (typeof ruleIndex !== 'number') return message;
  const place = `Rule ${ruleIndex + 1}`;
  return part === 'conditions' && typeof conditionIndex === 'number'
    ? `${place}, condition ${conditionIndex + 1}: ${message}`
    : `${place}: ${message}`;
}

/** Judges anything at all, such as an AI model's answer, and names what is wrong with it. */
export function checkBot(candidate: unknown, limits: BotLimits): BotVerdict {
  const parsed = createBotSchema(limits).safeParse(candidate);
  return parsed.success
    ? { isAccepted: true, bot: parsed.data }
    : { isAccepted: false, problems: parsed.error.issues.map(describeIssue) };
}
