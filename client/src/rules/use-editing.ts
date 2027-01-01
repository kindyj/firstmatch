import type { Bot, Vocabulary } from '@firstmatch/shared';
import { useState } from 'react';

import {
  addBlank,
  botOf,
  deleteDraft,
  draftsOf,
  isSameBot,
  replaceDraft,
  type DraftRule,
  type Drafts,
} from './draft';
import { change, open, startEditing, undo, type Editing, type RulePart } from './editing';

type Options = {
  bot: Bot;
  vocabulary: Vocabulary;
  /** Whether a blank rule waits in the list from the start, for a new player. */
  hasBlank: boolean;
  onSave: (bot: Bot) => void;
};

/** The player's rules on the screen. Every change that alters the bot is saved at once. */
export function useEditing({ bot, vocabulary, hasBlank, onSave }: Options) {
  const [editing, setEditing] = useState<Editing>(() => {
    const drafts = draftsOf(bot);
    return startEditing(hasBlank ? addBlank(drafts, vocabulary).drafts : drafts);
  });

  function take(next: Editing): void {
    setEditing(next);
    const changed = botOf(next.drafts);
    if (!isSameBot(changed, botOf(editing.drafts))) onSave(changed);
  }

  const changeList = (drafts: Drafts) => take(change(editing, drafts));
  return {
    ...editing,
    editing,
    canUndo: editing.past.length > 0,
    changeList,
    changeRule: (changed: DraftRule, isPartDone = false) => {
      const next = change(editing, replaceDraft(editing.drafts, changed));
      take(isPartDone ? { ...next, part: null } : next);
    },
    add: () => {
      const added = addBlank(editing.drafts, vocabulary);
      take(open(change(editing, added.drafts), added.id, null));
    },
    remove: (id: number) => changeList(deleteDraft(editing.drafts, id)),
    /** Takes the unfinished rules out of the list, as if they had never been there. */
    dropBlanks: () => setEditing(startEditing(draftsOf(botOf(editing.drafts)))),
    open: (id: number | null, part: RulePart | null = null) => setEditing(open(editing, id, part)),
    undo: () => take(undo(editing)),
  };
}

export type RuleEditing = ReturnType<typeof useEditing>;
