import type { BotFrame } from '@firstmatch/shared';

/** A lost match, and what the player's bot did on the turn that decided it. */
export type LostMatch = {
  readonly matchIndex: number;
  /** How many points it was lost by. */
  readonly gap: number;
  readonly deciding: Pick<BotFrame, 'firedRuleIndex' | 'wasStunned'>;
};

export type LostGroup = {
  /** The rule of the bot, counted from 0, or what it did without one. */
  readonly by: number | 'noRule' | 'stunned';
  readonly matchCount: number;
  readonly worstMatchIndex: number;
};

/** The lost matches by the rule that fired on the turn that decided each, in the bot's order. */
export function groupLost(matches: readonly LostMatch[]): LostGroup[] {
  const groups = new Map<LostGroup['by'], LostMatch[]>();
  for (const match of matches) {
    const { firedRuleIndex, wasStunned } = match.deciding;
    const by = firedRuleIndex ?? (wasStunned ? 'stunned' : 'noRule');
    groups.set(by, [...(groups.get(by) ?? []), match]);
  }
  const placeOf = (by: LostGroup['by']) => (typeof by === 'number' ? by : Number.MAX_SAFE_INTEGER);
  return [...groups]
    .map(([by, lost]) => ({
      by,
      matchCount: lost.length,
      worstMatchIndex: lost.toSorted((one, other) => other.gap - one.gap)[0]?.matchIndex ?? 0,
    }))
    .toSorted((one, other) => placeOf(one.by) - placeOf(other.by));
}
