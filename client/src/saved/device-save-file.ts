import { File, Paths } from 'expo-file-system';

import type { SaveFile } from './save-file';

const NAME = 'game.json';

/** On the iPhone: a file in the app's own documents folder. */
export const deviceSaveFile: SaveFile = {
  read: () => {
    const file = new File(Paths.document, NAME);
    return file.exists ? file.textSync() : null;
  },
  write: (text) => new File(Paths.document, NAME).writeSync(text),
};
