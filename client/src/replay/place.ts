/** What it takes to find a square on the screen. */
export type Place = { readonly squareSize: number; readonly fieldSizeSquares: number };

export function pointOf(square: number, { squareSize, fieldSizeSquares }: Place) {
  return {
    x: (square % fieldSizeSquares) * squareSize,
    y: Math.floor(square / fieldSizeSquares) * squareSize,
  };
}
