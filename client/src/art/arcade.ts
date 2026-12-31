import { box, mirrored, triangle, type PieceSet, type Picture } from './shape.ts';

const CYAN = '#4de8ff';
const ORANGE = '#ff7a4d';
const YELLOW = '#ffe94a';
const WHITE = '#f2f3ff';
const VIOLET = '#7f88ff';
const DARK = '#05060d';

function home(color: string, fill: string): Picture {
  return [
    box([6, 6, 88, 88], fill, { outline: { width: 7, color } }),
    triangle('up', [22, 24, 56, 28], color),
    box([32, 52, 36, 24], color),
    box([44, 60, 12, 16], fill),
  ];
}

const foxHalf: Picture = [
  triangle('up', [12, 4, 32, 40], CYAN),
  triangle('up', [20, 18, 16, 22], '#0c3a4a'),
];
const crabHalf: Picture = [
  box([4, 38, 26, 7], ORANGE, { turnDegrees: 28 }),
  box([0, 56, 26, 7], ORANGE),
  box([4, 74, 26, 7], ORANGE, { turnDegrees: -28 }),
  box([33, 8, 6, 26], ORANGE, { turnDegrees: -14 }),
  box([26, 4, 12, 12], ORANGE),
];

/** Bright lines on black: a fox against a crab, over pips and stars. */
export const arcade: PieceSet = {
  mine: [
    ...foxHalf,
    ...mirrored(foxHalf),
    triangle('down', [12, 62, 76, 36], CYAN),
    box([12, 32, 76, 32], '#0c3a4a', { outline: { width: 6, color: CYAN } }),
    box([21, 56, 58, 8], '#0c3a4a'),
    triangle('down', [21, 63, 58, 26], '#0c3a4a'),
    box([27, 42, 12, 18], WHITE),
    box([61, 42, 12, 18], WHITE),
    triangle('down', [42, 74, 16, 12], WHITE),
  ],
  rival: [
    ...crabHalf,
    ...mirrored(crabHalf),
    box([18, 30, 64, 54], '#3d160b', { radius: 16, outline: { width: 6, color: ORANGE } }),
    box([29, 44, 16, 14], WHITE),
    box([55, 44, 16, 14], WHITE),
    box([37, 48, 8, 10], DARK),
    box([55, 48, 8, 10], DARK),
    box([34, 67, 32, 6], ORANGE),
  ],
  myHome: home(CYAN, '#0b2a38'),
  rivalHome: home(ORANGE, '#36170f'),
  turnip: [
    box([26, 26, 48, 48], '#33365c', { turnDegrees: 45 }),
    box([33, 33, 34, 34], WHITE, { turnDegrees: 45 }),
  ],
  gold: [
    triangle('up', [30, 4, 40, 50], YELLOW),
    triangle('down', [30, 46, 40, 50], YELLOW),
    triangle('left', [4, 30, 50, 40], YELLOW),
    triangle('right', [46, 30, 50, 40], YELLOW),
    box([30, 30, 40, 40], YELLOW),
    box([42, 42, 16, 16], DARK, { turnDegrees: 45 }),
  ],
  rock: [
    box([12, 12, 76, 76], '#11143c', { outline: { width: 6, color: VIOLET } }),
    box([18, 18, 64, 20], '#2c3277'),
    box([18, 38, 64, 5], VIOLET),
    box([47, 43, 5, 40], VIOLET),
  ],
};
