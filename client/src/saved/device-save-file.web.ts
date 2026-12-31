import type { SaveFile } from './save-file';

const KEY = 'firstmatch.game';
const UNREADABLE_KEY = 'firstmatch.game.unreadable';

/** On the website: the browser's local storage. */
export const deviceSaveFile: SaveFile = {
  read: () => localStorage.getItem(KEY),
  write: (text) => localStorage.setItem(KEY, text),
  setAside: (text) => localStorage.setItem(UNREADABLE_KEY, text),
};
