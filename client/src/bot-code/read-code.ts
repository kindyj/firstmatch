import { decodeBot, type Bot, type BotLimits } from '@firstmatch/shared';

export type CodeReading =
  | { readonly kind: 'usable'; readonly bot: Bot }
  | { readonly kind: 'locked'; readonly bot: Bot; readonly lockedChecks: readonly string[] }
  | { readonly kind: 'refused' };

/** Reads a pasted code: whether it is a bot, and whether the player has unlocked all it checks. */
export function readCode(code: string, unlocked: BotLimits, whole: BotLimits): CodeReading {
  const verdict = decodeBot(code, whole);
  if (!verdict.isAccepted) return { kind: 'refused' };
  const checks = verdict.bot.flatMap(({ conditions }) => conditions.map(({ check }) => check));
  const lockedChecks = [...new Set(checks)].filter(
    (check) => !Object.hasOwn(unlocked.vocabulary.checks, check),
  );
  return lockedChecks.length > 0
    ? { kind: 'locked', bot: verdict.bot, lockedChecks }
    : { kind: 'usable', bot: verdict.bot };
}
