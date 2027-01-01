import type { Bot } from '@firstmatch/shared';

import { botOf, finishedRule, type Drafts } from './draft.ts';

/** The part of a rule whose choices are in front. */
export type RulePart =
  | { readonly kind: 'check' | 'amount'; readonly conditionIndex: number }
  | { readonly kind: 'join' }
  | { readonly kind: 'action' };

/** The player's rules while the screen is open. */
export type Editing = {
  readonly drafts: Drafts;
  /** The lists before each change, the latest last. */
  readonly past: readonly Drafts[];
  readonly openId: number | null;
  readonly part: RulePart | null;
};

export function startEditing(drafts: Drafts): Editing {
  return { drafts, past: [], openId: null, part: null };
}

/** Takes a changed list, and keeps the one before it for Undo. */
export function change(editing: Editing, drafts: Drafts): Editing {
  if (JSON.stringify(drafts) === JSON.stringify(editing.drafts)) return editing;
  const openId = drafts.some(({ id }) => id === editing.openId) ? editing.openId : null;
  return {
    drafts,
    past: [...editing.past, editing.drafts],
    openId,
    part: openId === null ? null : editing.part,
  };
}

/** Puts back the list as it was before the last change. */
export function undo(editing: Editing): Editing {
  const before = editing.past.at(-1);
  if (before === undefined) return editing;
  const openId = before.some(({ id }) => id === editing.openId) ? editing.openId : null;
  return { drafts: before, past: editing.past.slice(0, -1), openId, part: null };
}

export function open(editing: Editing, openId: number | null, part: RulePart | null): Editing {
  return { ...editing, openId, part };
}

/** The bot to play: none while a rule is open, so nothing is played before a change is finished. */
export function botToPlay({ drafts, openId }: Editing): Bot | null {
  return openId === null ? botOf(drafts) : null;
}

/** Where each rule of the bot stands on the screen, counted from 1, unfinished ones included. */
export function ruleNumbersOf(drafts: Drafts): readonly number[] {
  return drafts.flatMap((draft, index) => (finishedRule(draft) === null ? [] : [index + 1]));
}
