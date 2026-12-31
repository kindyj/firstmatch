import type { SaveFile } from './save-file';
import { freshGame, readSavedGame, writeSavedGame, type SavedGame } from './saved-game.ts';

export type SavedState = {
  /** Null until the device was read. */
  readonly game: SavedGame | null;
  /** Whether the device refuses to keep anything, as a browser set to block storage does. */
  readonly isUnsaved: boolean;
};

export type SavedGameStore = {
  readonly get: () => SavedState;
  /** Calls the listener after every change, until what it returns is called. */
  readonly subscribe: (listener: () => void) => () => void;
  readonly load: () => void;
  readonly update: (change: (game: SavedGame) => SavedGame) => void;
};

/** The saved game while the app is open. It is read once, and written after every change. */
export function createSavedGameStore(file: SaveFile): SavedGameStore {
  let state: SavedState = { game: null, isUnsaved: false };
  // Off when the saved text was neither read nor set aside: then it is never written over.
  let canWrite = false;
  const listeners = new Set<() => void>();

  function set(next: SavedState): void {
    state = next;
    for (const listener of listeners) listener();
  }

  function load(): void {
    let game = freshGame;
    try {
      const text = file.read();
      const reading = readSavedGame(text);
      game = reading.game;
      if (text !== null && !reading.isWhole) file.setAside(text);
      canWrite = true;
    } catch {
      canWrite = false;
    }
    set({ game, isUnsaved: !canWrite });
  }

  function write(game: SavedGame): boolean {
    if (!canWrite) return false;
    try {
      file.write(writeSavedGame(game));
      return true;
    } catch {
      return false;
    }
  }

  return {
    get: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load,
    update: (change) => {
      if (state.game === null) return;
      const game = change(state.game);
      set({ game, isUnsaved: !write(game) });
    },
  };
}
