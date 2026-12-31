/** The one text the app keeps on the device. Each platform has its own in `device-save-file`. */
export type SaveFile = {
  /** Null when nothing was saved yet. */
  read: () => string | null;
  write: (text: string) => void;
  /** Keeps a copy of text that could not be read, which the next `write` would lose. */
  setAside: (text: string) => void;
};
