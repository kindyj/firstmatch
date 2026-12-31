import { checkBot, type BotLimits, type BotVerdict } from './check-bot.ts';
import type { Bot, Comparison, Condition, Rule } from './rule.ts';
import {
  actionDefinition,
  checkDefinition,
  type ActionDefinition,
  type CheckDefinition,
  type Vocabulary,
} from './vocabulary.ts';

/*
 * A code is the kind of challenge's letter and the format's version, then the rules, then a
 * checksum, with a dash between them. A rule is its join's letter, its action's letter, and four
 * characters for each condition: the check, the comparison, and the number in base 36.
 */
const FORMAT_VERSION = '1';
const NUMBER_LENGTH = 2;
const LARGEST_NUMBER = 36 ** NUMBER_LENGTH - 1;
const NO_COMPARISON = '0';
const COMPARISON_LETTERS: Readonly<Record<Comparison, string>> = {
  atMost: 'M',
  moreThan: 'G',
  atLeast: 'A',
  lessThan: 'L',
  exactly: 'E',
};
const JOIN_LETTERS: Readonly<Record<Rule['join'], string>> = { and: 'A', or: 'O' };
const RULE_PATTERN = /^([AO])([A-Z])((?:[A-Z][A-Z0][0-9A-Z]{2})+)$/;
const CONDITION_PATTERN = /([A-Z])([A-Z0])([0-9A-Z]{2})/g;

const refused: BotVerdict = { isAccepted: false, problems: ['This is not a bot code.'] };

/** Two characters that change when any one character does, or when two neighbours swap. */
function checksum(text: string): string {
  const PRIME = 1291;
  let sum = 0;
  for (const character of text) sum = (sum * 41 + character.charCodeAt(0)) % PRIME;
  return toBase36(sum);
}

function toBase36(number: number): string {
  if (number < 0 || number > LARGEST_NUMBER) throw new RangeError(`${number} does not fit a code.`);
  return number.toString(36).toUpperCase().padStart(NUMBER_LENGTH, '0');
}

function encodeCondition(vocabulary: Vocabulary, condition: Condition): string {
  const { comparison, number } = condition;
  return [
    checkDefinition(vocabulary, condition.check).letter,
    comparison === undefined ? NO_COMPARISON : COMPARISON_LETTERS[comparison],
    toBase36(number ?? 0),
  ].join('');
}

function encodeRule(vocabulary: Vocabulary, { join, conditions, action }: Rule): string {
  return [
    JOIN_LETTERS[join],
    actionDefinition(vocabulary, action).letter,
    ...conditions.map((condition) => encodeCondition(vocabulary, condition)),
  ].join('');
}

/** A short code a player can send to a friend. */
export function encodeBot(vocabulary: Vocabulary, bot: Bot): string {
  const rules = bot.map((rule) => encodeRule(vocabulary, rule));
  const body = [vocabulary.letter + FORMAT_VERSION, ...rules].join('-');
  return `${body}-${checksum(body)}`;
}

function idWithLetter(
  definitions: Readonly<Record<string, CheckDefinition | ActionDefinition>>,
  letter: string,
): string | undefined {
  return Object.keys(definitions).find((id) => definitions[id]?.letter === letter);
}

function decodeConditions(vocabulary: Vocabulary, text: string): unknown[] {
  return [...text.matchAll(CONDITION_PATTERN)].map(([, checkLetter = '', letter, digits = '']) => {
    const check = idWithLetter(vocabulary.checks, checkLetter);
    const definition = check === undefined ? undefined : vocabulary.checks[check];
    const comparison = Object.entries(COMPARISON_LETTERS).find((entry) => entry[1] === letter)?.[0];
    return {
      check,
      ...(comparison !== undefined && { comparison }),
      ...(definition?.numbers !== undefined && { number: Number.parseInt(digits, 36) }),
    };
  });
}

function decodeRule(vocabulary: Vocabulary, text: string): unknown {
  const [, joinLetter, actionLetter = '', conditions = ''] = RULE_PATTERN.exec(text) ?? [];
  return {
    join: joinLetter === JOIN_LETTERS.or ? 'or' : 'and',
    action: idWithLetter(vocabulary.actions, actionLetter),
    conditions: decodeConditions(vocabulary, conditions),
  };
}

/** Reads a pasted code, or anything else. The bot in it must also be legal under the limits. */
export function decodeBot(code: unknown, limits: BotLimits): BotVerdict {
  if (typeof code !== 'string') return refused;
  const { vocabulary, maxRules, maxConditionsPerRule } = limits;
  const text = code.trim().toUpperCase();
  const longestCode = 5 + maxRules * (3 + maxConditionsPerRule * 4);
  if (text.length > longestCode) return refused;

  const [heading, ...rules] = text.split('-');
  const claimedChecksum = rules.pop();
  if (heading !== vocabulary.letter + FORMAT_VERSION) return refused;
  if (claimedChecksum !== checksum([heading, ...rules].join('-'))) return refused;

  const verdict = checkBot(
    rules.map((rule) => decodeRule(vocabulary, rule)),
    limits,
  );
  // One bot has one code: a second spelling of the same bot is not a code this app wrote.
  if (verdict.isAccepted && encodeBot(vocabulary, verdict.bot) !== text) return refused;
  return verdict;
}
