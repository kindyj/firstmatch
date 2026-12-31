import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import type { SaveFile } from './save-file';
import { freshGame, readSavedGame, writeSavedGame, type SavedGame } from './saved-game';

type Saved = {
  /** Null until the device was read, which happens after the first drawing. */
  readonly game: SavedGame | null;
  readonly update: (change: (game: SavedGame) => SavedGame) => void;
  /** Whether the device refuses to keep anything, as a browser set to block storage does. */
  readonly isUnsaved: boolean;
};

const SavedContext = createContext<Saved | null>(null);

type Props = PropsWithChildren<{ file: SaveFile }>;

/** Reads the saved game once and writes it after every change. */
export function SavedGameProvider({ file, children }: Props) {
  const [game, setGame] = useState<SavedGame | null>(null);
  const [isUnsaved, setIsUnsaved] = useState(false);
  // What could not be read is never written over: it may be readable the next time.
  const [isRead, setIsRead] = useState(false);

  // Not while drawing: the website's pages are built where there is no storage.
  useEffect(() => {
    try {
      setGame(readSavedGame(file.read()));
      setIsRead(true);
    } catch {
      setIsUnsaved(true);
      setGame(freshGame);
    }
  }, [file]);

  useEffect(() => {
    if (game === null || !isRead) return;
    try {
      file.write(writeSavedGame(game));
      setIsUnsaved(false);
    } catch {
      setIsUnsaved(true);
    }
  }, [file, game, isRead]);

  const update: Saved['update'] = (change) =>
    setGame((current) => (current === null ? null : change(current)));

  return <SavedContext value={{ game, update, isUnsaved }}>{children}</SavedContext>;
}

export function useSaved(): Saved {
  const saved = use(SavedContext);
  if (saved === null) throw new Error('There is no SavedGameProvider around this.');
  return saved;
}

/** The saved game, for what is drawn inside a `Screen`, which waits for it. */
export function useGame() {
  const { game, update } = useSaved();
  if (game === null) throw new Error('The saved game was not read yet.');
  return { game, update };
}
