import { fits, holds, type Bot, type Condition, type Reading } from '../rules/index.ts';
import type { DuelSettings } from './challenge.ts';
import type { Replay, ReplayFrame } from './replay.ts';
import { createRoutes } from './routes.ts';
import { createSituation, type SeenDuel } from './situation.ts';
import type { ItemKind } from './state.ts';

/** What became of one rule on a turn. */
export type RuleReading =
  | { readonly kind: 'fired' }
  /** A rule above it fired, or the bot sat the turn out. */
  | { readonly kind: 'notRead' }
  /** The first of its conditions that did not hold, and what the check found. */
  | { readonly kind: 'doesNotFit'; readonly condition: Condition; readonly reading: Reading }
  /** It fitted, and its action had no move. */
  | { readonly kind: 'cannotBeDone' };

/** What the left bot's rules came to on a turn, counted from 1, in the order of the list. */
export type RuleReader = (turn: number) => readonly RuleReading[];

/**
 * Works out from a replay why each rule was passed over. A bot reads its rules before it moves, so
 * a turn is read from the frame before it, by the same code that plays a match.
 */
export function createRuleReader(settings: DuelSettings, replay: Replay, bot: Bot): RuleReader {
  const { fieldSizeSquares, homes, rocks, frames } = replay;
  const routes = {
    left: createRoutes(fieldSizeSquares, [...rocks, homes.right]),
    right: createRoutes(fieldSizeSquares, [...rocks, homes.left]),
  };

  function seenIn({ bots, turnips, gold }: ReplayFrame, turnsLeft: number): SeenDuel {
    const items = new Array<ItemKind | null>(fieldSizeSquares ** 2).fill(null);
    for (const square of turnips) items[square] = 'turnip';
    for (const square of gold) items[square] = 'gold';
    return {
      items,
      map: { routes },
      bots: {
        left: { ...bots.left, homeSquare: homes.left },
        right: { ...bots.right, homeSquare: homes.right },
      },
      turnsLeft,
    };
  }

  return (turn) => {
    const before = frames[turn - 1];
    const after = frames[turn];
    if (before === undefined || after === undefined || after.bots.left.wasStunned) {
      return bot.map(() => ({ kind: 'notRead' }));
    }
    const situation = createSituation(seenIn(before, frames.length - turn), 'left', settings);
    let hasFired = false;
    return bot.map((rule): RuleReading => {
      if (hasFired) return { kind: 'notRead' };
      if (!fits(rule, situation)) {
        const condition = rule.conditions.find((one) => !holds(one, situation));
        if (condition === undefined) throw new Error('A rule that does not fit has a reason.');
        return { kind: 'doesNotFit', condition, reading: situation.read(condition.check) };
      }
      if (situation.plan(rule.action) === null) return { kind: 'cannotBeDone' };
      hasFired = true;
      return { kind: 'fired' };
    });
  };
}
