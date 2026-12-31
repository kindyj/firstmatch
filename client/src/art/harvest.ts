import { box, oval, triangle, type PieceSet, type Picture } from './shape.ts';

const INK = '#2a1537';
const CREAM = '#fff4f6';
const WHEEL = '#1a1022';

const LEAVES: Picture = [
  oval([22, 8, 14, 36], '#6fbf73', { turnDegrees: -42 }),
  oval([64, 8, 14, 36], '#6fbf73', { turnDegrees: 42 }),
  oval([42, 0, 16, 40], '#94db8c'),
];

/** Round and low, with a red top. */
const TURNIP: Picture = [
  ...LEAVES,
  triangle('down', [36, 72, 28, 26], '#d9c3d8'),
  oval([14, 32, 72, 54], CREAM),
  box([14, 32, 72, 30], '#ee6f9f', { radius: 28 }),
  oval([24, 40, 18, 9], '#ffffff', { turnDegrees: -25 }),
];

/** Long and pointed under one leaf, with a spark, so that its shape alone tells it from a turnip. */
const GOLD: Picture = [
  oval([42, 0, 16, 32], '#94db8c'),
  triangle('down', [20, 38, 60, 60], '#ffb321'),
  box([18, 24, 64, 20], '#ffe07a', { radius: 10 }),
  box([36, 54, 20, 5], '#e08e12'),
  box([46, 68, 14, 5], '#e08e12'),
  triangle('up', [78, 4, 14, 14], '#fffbe2'),
  triangle('down', [78, 16, 14, 14], '#fffbe2'),
];

function home(roof: string): Picture {
  return [
    box([18, 44, 64, 46], '#5a2f45', { radius: 5 }),
    triangle('up', [4, 8, 92, 42], roof),
    box([36, 58, 28, 32], '#fff0b8', { radius: 12 }),
    box([48, 58, 4, 32], '#5a2f45'),
  ];
}

/** A robot on tracks with a basket of turnips, against a red harvester. */
export const harvest: PieceSet = {
  mine: [
    box([14, 72, 22, 26], WHEEL, { radius: 9 }),
    box([64, 72, 22, 26], WHEEL, { radius: 9 }),
    oval([26, 4, 20, 18], '#ee6f9f'),
    oval([52, 4, 20, 18], '#ee6f9f'),
    box([22, 14, 56, 22], '#a8683d', { radius: 4 }),
    box([18, 12, 64, 7], '#cf8b56', { radius: 4 }),
    box([12, 34, 76, 54], '#ffd34d', { radius: 16 }),
    box([20, 42, 60, 26], INK, { radius: 13 }),
    oval([44, 45, 20, 20], '#d6fff2'),
    oval([52, 50, 10, 10], INK),
    box([38, 75, 24, 5], '#8a5a0a', { radius: 3 }),
  ],
  rival: [
    box([18, 4, 11, 34], '#a58fb4', { radius: 4 }),
    box([71, 4, 11, 34], '#a58fb4', { radius: 4 }),
    box([32, 16, 36, 22], '#6b4a7a', { radius: 4 }),
    box([8, 34, 84, 48], '#ff7a66', { radius: 12 }),
    oval([10, 66, 32, 32], WHEEL),
    oval([58, 66, 32, 32], WHEEL),
    oval([19, 75, 14, 14], '#927199'),
    oval([67, 75, 14, 14], '#927199'),
    box([20, 42, 60, 20], INK, { radius: 8 }),
    oval([34, 44, 16, 16], '#ffe9c4'),
    oval([35, 50, 8, 8], INK),
    box([24, 38, 36, 9], '#ff7a66', { turnDegrees: 12 }),
  ],
  myHome: home('#ffd34d'),
  rivalHome: home('#ff7a66'),
  turnip: TURNIP,
  gold: GOLD,
  rock: [
    oval([4, 70, 92, 24], '#35274a'),
    box([10, 28, 80, 56], '#7d6b92', { radius: 26 }),
    box([48, 40, 42, 44], '#604f78', { radius: 20 }),
    oval([22, 36, 30, 10], '#b9a7cf', { turnDegrees: -18 }),
  ],
};
