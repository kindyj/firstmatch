import type { SaveFile } from './save-file';

/** What a save needs of the device's files. */
export type Folder = {
  /** Null when there is no such file. */
  read: (name: string) => string | null;
  write: (name: string, text: string) => void;
  /** Gives a file the name of another, which goes first. */
  replace: (from: string, to: string) => void;
};

const CURRENT = 'game.json';
const NEW = 'game.new.json';
const UNREADABLE = 'game.unreadable.json';

/**
 * A save that an app killed halfway cannot break. The text goes to a second file, which then takes
 * the place of the first. In the moment between, only the second is there, and it is whole.
 */
export function createSafeFile(folder: Folder): SaveFile {
  return {
    read: () => folder.read(CURRENT) ?? folder.read(NEW),
    write: (text) => {
      // Left by an app killed in that moment. It is all there is, so it is not written over.
      const isReplaceUnfinished = folder.read(CURRENT) === null && folder.read(NEW) !== null;
      if (isReplaceUnfinished) folder.replace(NEW, CURRENT);
      folder.write(NEW, text);
      folder.replace(NEW, CURRENT);
    },
    setAside: (text) => folder.write(UNREADABLE, text),
  };
}
