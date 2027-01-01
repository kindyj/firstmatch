import type { Reading, Situation } from '../rules/index.ts';
import type { DuelSettings } from './challenge.ts';
import { centerOf, otherSide, type Side } from './field.ts';
import type { DuelMap } from './map.ts';
import { weightOf, type BotState, type ItemKind } from './state.ts';

/** As much of a duel as a bot can look at. */
export type SeenDuel = {
  readonly items: readonly (ItemKind | null)[];
  readonly map: Pick<DuelMap, 'routes'>;
  readonly bots: Readonly<
    Record<Side, Readonly<Pick<BotState, 'homeSquare' | 'square' | 'bagWeight' | 'score'>>>
  >;
  readonly turnsLeft: number;
};

/** What one bot sees and could do now. A move is the square the bot tries to be on next. */
export function createSituation(
  state: SeenDuel,
  side: Side,
  settings: DuelSettings,
): Situation<number> {
  const { items, map, turnsLeft } = state;
  const me = state.bots[side];
  const rival = state.bots[otherSide(side)];
  const routes = map.routes[side];

  function nearest(kind: ItemKind): { square: number; steps: number } | null {
    let found: { square: number; steps: number } | null = null;
    // By number and not with entries(): this is the engine's busiest loop.
    for (let square = 0; square < items.length; square++) {
      if (items[square] !== kind) continue;
      const steps = routes.stepsBetween(me.square, square);
      if (steps === null) continue;
      // Of two as near, left takes the lower square and right the higher, its mirror image.
      const isNearer =
        found === null || steps < found.steps || (steps === found.steps && side === 'right');
      if (isNearer) found = { square, steps };
    }
    return found;
  }

  const stepsTo = (square: number): Reading => routes.stepsBetween(me.square, square) ?? 'nothing';
  const stepToward = (square: number) => routes.nextStep(me.square, square, side);

  function read(check: string): Reading {
    switch (check) {
      case 'nearestTurnip':
        return nearest('turnip')?.steps ?? 'nothing';
      case 'nearestGold':
        return nearest('gold')?.steps ?? 'nothing';
      case 'rival':
        return stepsTo(rival.square);
      case 'myHome':
        return stepsTo(me.homeSquare);
      case 'myBag':
        return me.bagWeight;
      case 'rivalBag':
        return rival.bagWeight;
      case 'bagsCompared':
        return me.bagWeight - rival.bagWeight;
      case 'myLead':
        return me.score - rival.score;
      case 'rivalLead':
        return rival.score - me.score;
      case 'turnsLeft':
        return turnsLeft;
      default:
        throw new Error(`A duel has no check called "${check}".`);
    }
  }

  function stepTowardNearest(kind: ItemKind): number | null {
    if (me.bagWeight + weightOf(kind, settings) > settings.bagCapacityWeight) return null;
    const target = nearest(kind);
    return target === null ? null : stepToward(target.square);
  }

  function plan(action: string): number | null {
    switch (action) {
      case 'goToTurnip':
        return stepTowardNearest('turnip');
      case 'goToGold':
        return stepTowardNearest('gold');
      case 'goHome':
        return stepToward(me.homeSquare);
      case 'chaseRival':
        return stepToward(rival.square);
      case 'runFromRival':
        return routes.stepAway(me.square, rival.square, side);
      case 'goToCenter':
        return stepToward(centerOf(settings.fieldSizeSquares));
      case 'wait':
        return me.square;
      default:
        throw new Error(`A duel has no action called "${action}".`);
    }
  }

  return { read, plan };
}
