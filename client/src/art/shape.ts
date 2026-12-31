/** A rectangle, in a picture 100 wide and 100 high. A large radius makes it round. */
export type Box = {
  readonly kind: 'box';
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly radius?: number;
  readonly turnDegrees?: number;
  readonly outline?: { readonly width: number; readonly color: string };
};

export type Direction = 'up' | 'down' | 'left' | 'right';

/** A triangle that fills its rectangle and points one way. */
export type Triangle = {
  readonly kind: 'triangle';
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly direction: Direction;
};

export type Shape = Box | Triangle;

/** Shapes from back to front. All art is made of these, as plain views can draw them. */
export type Picture = readonly Shape[];

type BoxLook = Pick<Box, 'radius' | 'turnDegrees' | 'outline'>;
type Place = readonly [x: number, y: number, width: number, height: number];

export function box([x, y, width, height]: Place, color: string, look: BoxLook = {}): Box {
  return { kind: 'box', x, y, width, height, color, ...look };
}

/** An ellipse that fills its rectangle. */
export function oval(place: Place, color: string, look: BoxLook = {}): Box {
  return box(place, color, { radius: 100, ...look });
}

export function triangle(
  direction: Direction,
  [x, y, width, height]: Place,
  color: string,
): Triangle {
  return { kind: 'triangle', x, y, width, height, color, direction };
}

/** The same picture seen in a mirror. */
export function mirrored(picture: Picture): Picture {
  return picture.map((shape) => {
    const x = 100 - shape.x - shape.width;
    if (shape.kind === 'box') return { ...shape, x, turnDegrees: -(shape.turnDegrees ?? 0) };
    const { direction } = shape;
    const turned = direction === 'left' ? 'right' : direction === 'right' ? 'left' : direction;
    return { ...shape, x, direction: turned };
  });
}

export type PieceName = 'mine' | 'rival' | 'myHome' | 'rivalHome' | 'turnip' | 'gold' | 'rock';

/** How one theme draws everything on the field. */
export type PieceSet = Readonly<Record<PieceName, Picture>>;
