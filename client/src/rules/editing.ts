import type { Vocabulary } from '@firstmatch/shared';

import { addBlank, deleteDraft, finishedRule, type Drafts } from './draft.ts';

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

/**
 * Opens a new rule. One that is there with nothing in it yet is that new rule, so asking twice does
 * not give two.
 */
export function addRule(editing: Editing, vocabulary: Vocabulary): Editing {
  const untouched = editing.drafts.find(
    ({ conditions, action }) => conditions.length === 0 && action === null,
  );
  if (untouched !== undefined) return open(editing, untouched.id, null);
  const added = addBlank(editing.drafts, vocabulary);
  return open(change(editing, added.drafts), added.id, null);
}

/** Takes a rule out as if it had never been there. The changes to the others can still be undone. */
export function forget(editing: Editing, id: number): Editing {
  const drafts = deleteDraft(editing.drafts, id);
  const past = editing.past.map((before) => deleteDraft(before, id));
  const openId = editing.openId === id ? null : editing.openId;
  return {
    drafts,
    // A change to that rule alone has left nothing to undo.
    past: past.filter(
      (before, index) => JSON.stringify(before) !== JSON.stringify(past[index + 1] ?? drafts),
    ),
    openId,
    part: openId === null ? null : editing.part,
  };
}

/** Where each rule of the bot stands on the screen, counted from 1, unfinished ones included. */
export function ruleNumbersOf(drafts: Drafts): readonly number[] {
  return drafts.flatMap((draft, index) => (finishedRule(draft) === null ? [] : [index + 1]));
}
