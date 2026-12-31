/** The one text the app keeps on the device. Each platform has its own in `device-save-file`. */
export type SaveFile = {
  /** Null when nothing was saved yet. */
  read: () => string | null;
  write: (text: string) => void;
};
