/** The two homes: left is at the bottom left of the field, right at the top right. */
export type Side = 'left' | 'right';
export const SIDES: readonly Side[] = ['left', 'right'];

export function otherSide(side: Side): Side {
  return side === 'left' ? 'right' : 'left';
}

/** Squares are numbered from 0 at the top left, along each row and then down. */
export function squareAt(row: number, column: number, fieldSizeSquares: number): number {
  return row * fieldSizeSquares + column;
}

/** The square in the same place as seen from the other home: the field turned half round. */
export function mirrorOf(square: number, fieldSizeSquares: number): number {
  return fieldSizeSquares ** 2 - 1 - square;
}

export function centerOf(fieldSizeSquares: number): number {
  return (fieldSizeSquares ** 2 - 1) / 2;
}

/** The squares above, right, left and below, in that order. */
export function neighborsOf(square: number, fieldSizeSquares: number): number[] {
  const column = square % fieldSizeSquares;
  const neighbors: number[] = [];
  if (square >= fieldSizeSquares) neighbors.push(square - fieldSizeSquares);
  if (column < fieldSizeSquares - 1) neighbors.push(square + 1);
  if (column > 0) neighbors.push(square - 1);
  if (square < fieldSizeSquares * (fieldSizeSquares - 1)) neighbors.push(square + fieldSizeSquares);
  return neighbors;
}
