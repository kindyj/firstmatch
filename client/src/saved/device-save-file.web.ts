import type { SaveFile } from './save-file';

const KEY = 'firstmatch.game';

/** On the website: the browser's local storage. */
export const deviceSaveFile: SaveFile = {
  read: () => localStorage.getItem(KEY),
  write: (text) => localStorage.setItem(KEY, text),
};
