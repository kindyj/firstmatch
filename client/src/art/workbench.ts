import { box, oval, triangle, type PieceSet, type Picture } from './shape.ts';

const BRASS = '#d29f45';
const PALE_BRASS = '#ffe3a0';
const DARK = '#1c120b';
const STEEL = '#c9d2ce';

function wheel(x: number): Picture {
  return [oval([x, 72, 26, 26], DARK), oval([x + 7, 79, 12, 12], BRASS)];
}

function home(color: string): Picture {
  return [
    box([6, 6, 88, 88], '#12261d', { radius: 6, outline: { width: 8, color } }),
    triangle('up', [22, 22, 56, 28], '#fff6de'),
    box([32, 50, 36, 26], '#fff6de'),
    box([44, 58, 12, 18], '#12261d'),
  ];
}

const TEETH: Picture = [0, 45, 90, 135].map((turnDegrees) =>
  box([41, 4, 18, 92], PALE_BRASS, { turnDegrees, radius: 4 }),
);

/** A wind-up duck against a ladybug, over nuts and brass cogs. */
export const workbench: PieceSet = {
  mine: [
    box([18, 14, 8, 30], BRASS),
    oval([8, 6, 14, 14], BRASS),
    oval([22, 6, 14, 14], BRASS),
    triangle('left', [0, 38, 24, 24], '#2b7480'),
    box([8, 40, 72, 40], '#6fc2c6', { radius: 20 }),
    oval([22, 48, 34, 20], '#2b7480'),
    oval([50, 8, 38, 40], '#6fc2c6'),
    triangle('right', [84, 22, 16, 16], '#f0a93a'),
    oval([66, 18, 11, 11], '#ffffff'),
    oval([70, 21, 6, 6], DARK),
    ...wheel(14),
    ...wheel(54),
  ],
  rival: [
    box([62, 0, 8, 26], BRASS),
    oval([52, 0, 14, 14], BRASS),
    oval([66, 0, 14, 14], BRASS),
    oval([0, 38, 36, 38], DARK),
    box([14, 18, 82, 62], '#e2553a', { radius: 30 }),
    box([54, 18, 5, 62], DARK),
    oval([32, 30, 16, 16], DARK),
    oval([68, 28, 16, 16], DARK),
    oval([34, 56, 14, 14], DARK),
    oval([70, 54, 14, 14], DARK),
    oval([6, 46, 13, 13], '#fff6de'),
    oval([8, 51, 6, 6], DARK),
    ...wheel(18),
    ...wheel(60),
  ],
  myHome: home('#8edade'),
  rivalHome: home('#ff8f74'),
  turnip: [
    box([20, 20, 60, 60], '#7d8a86', { radius: 10 }),
    box([20, 20, 60, 60], STEEL, { radius: 10, turnDegrees: 45 }),
    oval([36, 36, 28, 28], '#2f5646'),
  ],
  gold: [...TEETH, oval([18, 18, 64, 64], BRASS), oval([38, 38, 24, 24], '#2f5646')],
  rock: [
    box([8, 8, 84, 84], '#d79a5b', { radius: 3 }),
    box([8, 8, 84, 10], '#f3c388', { radius: 3 }),
    box([20, 24, 60, 56], '#b97a3f', { outline: { width: 5, color: '#8a5426' } }),
    box([46, 24, 8, 56], '#8a5426'),
  ],
};
