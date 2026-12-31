import { File, Paths } from 'expo-file-system';

import { createSafeFile } from './safe-file';

const fileCalled = (name: string) => new File(Paths.document, name);

/** On the iPhone: files in the app's own documents folder. */
export const deviceSaveFile = createSafeFile({
  read: (name) => {
    const file = fileCalled(name);
    return file.exists ? file.textSync() : null;
  },
  write: (name, text) => fileCalled(name).writeSync(text),
  replace: (from, to) => fileCalled(from).moveSync(fileCalled(to), { overwrite: true }),
});
