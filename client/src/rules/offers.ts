import {
  describeCheck,
  rivals,
  type BotLimits,
  type DuelAction,
  type DuelCheck,
  type Vocabulary,
} from '@firstmatch/shared';

import type { PieceName } from '../art';

import { offersOf, type DraftRule } from './draft.ts';

export type Offer = {
  readonly id: string;
  readonly label: string;
  readonly pieces: readonly PieceName[];
};

const checkPieces: Readonly<Record<DuelCheck, readonly PieceName[]>> = {
  always: [],
  nearestTurnip: ['turnip'],
  nearestGold: ['gold'],
  rival: ['rival'],
  myHome: ['myHome'],
  myBag: ['mine'],
  rivalBag: ['rival'],
  bagsCompared: ['mine', 'rival'],
  myLead: ['mine'],
  rivalLead: ['rival'],
  turnsLeft: [],
};

const actionPieces: Readonly<Record<DuelAction, readonly PieceName[]>> = {
  goToTurnip: ['turnip'],
  goToGold: ['gold'],
  goHome: ['myHome'],
  chaseRival: ['rival'],
  runFromRival: ['rival'],
  goToCenter: [],
  wait: [],
};

const piecesOf = (pieces: Readonly<Record<string, readonly PieceName[]>>, id: string) =>
  pieces[id] ?? [];

/** What a condition may check, by name alone: choosing one sets how it compares. */
export function checkOffers(
  draft: DraftRule,
  conditionIndex: number,
  vocabulary: Vocabulary,
): Offer[] {
  return offersOf(draft, conditionIndex, vocabulary).map((id) => ({
    id,
    label: describeCheck(vocabulary, id),
    pieces: piecesOf(checkPieces, id),
  }));
}

export function actionOffers(vocabulary: Vocabulary): Offer[] {
  return Object.entries(vocabulary.actions).map(([id, { phrase }]) => ({
    id,
    label: phrase,
    pieces: piecesOf(actionPieces, id),
  }));
}

export type LockedChecks = { readonly label: string; readonly rivalName: string };

/** The checks still locked, with the rival to beat for them, in the order they are met. */
export function lockedOffers(unlocked: BotLimits, whole: BotLimits): LockedChecks[] {
  return rivals.flatMap(({ name, unlocks }) => {
    const locked = unlocks.filter((check) => !(check in unlocked.vocabulary.checks));
    if (locked.length === 0) return [];
    const label = locked.map((check) => describeCheck(whole.vocabulary, check)).join(', ');
    return [{ label, rivalName: name }];
  });
}
