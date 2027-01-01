import { box, triangle, type Picture } from './shape.ts';

export type IconName =
  | 'play'
  | 'pause'
  | 'start'
  | 'back'
  | 'forward'
  | 'up'
  | 'down'
  | 'less'
  | 'more'
  | 'check'
  | 'lock'
  | 'bars';

/** The signs on buttons. Drawn, because the signs of a font look different on every device. */
export function iconOf(name: IconName, color: string): Picture {
  switch (name) {
    case 'play':
      return [triangle('right', [22, 10, 66, 80], color)];
    case 'pause':
      return [box([18, 12, 22, 76], color), box([60, 12, 22, 76], color)];
    case 'start':
      return [box([12, 14, 14, 72], color), triangle('left', [30, 14, 58, 72], color)];
    case 'back':
      return [triangle('left', [14, 14, 62, 72], color)];
    case 'forward':
      return [triangle('right', [24, 14, 62, 72], color)];
    case 'up':
      return [triangle('up', [10, 24, 80, 52], color)];
    case 'down':
      return [triangle('down', [10, 24, 80, 52], color)];
    case 'less':
      return [box([12, 42, 76, 16], color)];
    case 'more':
      return [box([12, 42, 76, 16], color), box([42, 12, 16, 76], color)];
    case 'check':
      return [
        box([10, 54, 40, 16], color, { turnDegrees: 45 }),
        box([26, 42, 70, 16], color, { turnDegrees: -50 }),
      ];
    case 'bars':
      return [18, 43, 68].map((y) => box([6, y, 88, 14], color));
    case 'lock':
      return [
        box([28, 8, 44, 56], 'transparent', { radius: 22, outline: { width: 10, color } }),
        box([14, 44, 72, 48], color, { radius: 6 }),
      ];
  }
}
