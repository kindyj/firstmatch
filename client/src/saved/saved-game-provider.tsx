import {
  createContext,
  use,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';

import type { SaveFile } from './save-file';
import { createSavedGameStore, type SavedGameStore, type SavedState } from './saved-game-store';

type Saved = SavedState & Pick<SavedGameStore, 'update'>;

const SavedContext = createContext<Saved | null>(null);

type Props = PropsWithChildren<{ file: SaveFile }>;

/** Gives the screens the saved game, once it was read from the device. */
export function SavedGameProvider({ file, children }: Props) {
  const [store] = useState(() => createSavedGameStore(file));
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  // Not while drawing: the website's pages are built where there is no storage.
  useEffect(store.load, [store]);
  return <SavedContext value={{ ...state, update: store.update }}>{children}</SavedContext>;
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
