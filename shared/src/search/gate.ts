import type { Standing } from './tournament.ts';

export type GateLimits = {
  /** Rejected when the strongest bot beats more than this share of the other strong ones. */
  readonly largestBeatenShare: number;
  /** Rejected when a two-rule bot places in this top share of the contenders. */
  readonly topShareClosedToTwoRules: number;
};

export type GateVerdict = {
  readonly isAccepted: boolean;
  /** Why it was rejected, in plain English. Empty when it was accepted. */
  readonly reasons: readonly string[];
  readonly strongestBeatenShare: number;
  /** The place of the best bot of at most two rules, from 1, or null when there is none. */
  readonly bestTwoRulePlace: number | null;
  readonly contenderCount: number;
};

export const defaultGateLimits: GateLimits = {
  largestBeatenShare: 0.9,
  topShareClosedToTwoRules: 0.25,
};

const FEWEST_CONTENDERS = 4;

const percent = (share: number) => `${Math.round(share * 100)}%`;

/**
 * Judges a challenge by the final standings of a search, best first. The strongest bot is held
 * against the top half of the contenders alone, because any good bot beats weak ones.
 */
export function judgeChallenge(
  standings: readonly Standing[],
  limits: GateLimits = defaultGateLimits,
): GateVerdict {
  const [strongest, ...others] = standings;
  if (strongest === undefined || standings.length < FEWEST_CONTENDERS) {
    throw new Error(`A challenge is judged on at least ${FEWEST_CONTENDERS} bots.`);
  }
  const strongOthers = others.slice(0, Math.ceil(standings.length / 2) - 1);
  const beaten = strongOthers.filter(({ name }) => (strongest.winShares[name] ?? 0) > 0.5);
  const strongestBeatenShare = beaten.length / strongOthers.length;

  const twoRuleIndex = standings.findIndex(({ bot }) => bot.length <= 2);
  const bestTwoRulePlace = twoRuleIndex < 0 ? null : twoRuleIndex + 1;
  const closedPlaces = Math.ceil(standings.length * limits.topShareClosedToTwoRules);

  const reasons: string[] = [];
  if (strongestBeatenShare > limits.largestBeatenShare) {
    reasons.push(
      `One bot beats ${percent(strongestBeatenShare)} of the other strong bots, over the limit of ${percent(limits.largestBeatenShare)}.`,
    );
  }
  if (bestTwoRulePlace !== null && bestTwoRulePlace <= closedPlaces) {
    reasons.push(
      `A bot of at most two rules is number ${bestTwoRulePlace} of ${standings.length}, inside the top ${closedPlaces}.`,
    );
  }
  return {
    isAccepted: reasons.length === 0,
    reasons,
    strongestBeatenShare,
    bestTwoRulePlace,
    contenderCount: standings.length,
  };
}
