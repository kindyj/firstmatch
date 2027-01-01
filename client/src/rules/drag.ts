/** Where a row lies in the list, from the list's own top. */
export type RowPlace = { readonly id: number; readonly top: number; readonly height: number };

/** The place in the list, counted from 0, of a row dragged by this much. */
export function dropIndex(rows: readonly RowPlace[], id: number, distance: number): number {
  const dragged = rows.find((row) => row.id === id);
  if (dragged === undefined) return 0;
  const middleOf = ({ top, height }: RowPlace) => top + height / 2;
  const middle = middleOf(dragged) + distance;
  return rows.filter((row) => row.id !== id && middleOf(row) < middle).length;
}

type View = {
  /** How far the list is scrolled, and how much of it is seen. */
  readonly offset: number;
  readonly height: number;
  readonly contentHeight: number;
};

/** How far to scroll so that a row is seen whole: not at all when it is already. */
export function offsetToShow(
  { offset, height, contentHeight }: View,
  top: number,
  rowHeight: number,
): number {
  const isSeen = top >= offset && top + rowHeight <= offset + height;
  if (isSeen) return offset;
  const wanted = top < offset || rowHeight > height ? top : top + rowHeight - height;
  return Math.max(0, Math.min(wanted, contentHeight - height));
}
