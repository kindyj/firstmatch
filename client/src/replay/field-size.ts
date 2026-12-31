const LARGEST = 480;
/** Below this the squares are too small to follow, and the screen scrolls instead. */
const SMALLEST = 200;

type Room = {
  readonly width: number;
  /** What the screen shows without scrolling. */
  readonly height: number;
  /** What the scores, the banner and the controls take of it. */
  readonly otherHeight: number;
};

/** The width and height of the field, so that all of a replay is seen without scrolling. */
export function fieldSizeFor({ width, height, otherHeight }: Room): number {
  return Math.max(SMALLEST, Math.min(width, height - otherHeight, LARGEST));
}
