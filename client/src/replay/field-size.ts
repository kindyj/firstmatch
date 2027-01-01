const LARGEST = 480;
/** Below this the squares are too small to follow. */
const SMALLEST = 200;

type Room = {
  readonly width: number;
  /** All of the screen. */
  readonly height: number;
  /** What the series, the controls and the least of the rule list take of it. */
  readonly otherHeight: number;
};

/** The width and height of the field, so that some of the rules are seen under it. */
export function fieldSizeFor({ width, height, otherHeight }: Room): number {
  return Math.max(SMALLEST, Math.min(width, height - otherHeight, LARGEST));
}
