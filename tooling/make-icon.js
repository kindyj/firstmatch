// Draws the app's icon and the website's favicon from the Arcade theme's own fox, and writes both.
// Run it after changing that drawing: node tooling/make-icon.js
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

import { arcade } from '../client/src/art/arcade.ts';
import { box } from '../client/src/art/shape.ts';

const IMAGES = join(import.meta.dirname, '..', 'client', 'assets', 'images');
const GROUND = '#05060d';
const GRID_LINE = '#1b1f4d';
/** Each pixel is the average of this many points on a side, which smooths slanted edges. */
const POINTS_PER_SIDE = 4;

const grid = [1, 2, 3, 4, 5].flatMap((line) => {
  const at = (line * 100) / 6 - 0.4;
  return [box([at, 0, 0.8, 100], GRID_LINE), box([0, at, 100, 0.8], GRID_LINE)];
});
/** The fox, smaller than the icon: iOS rounds the corners off. */
const fox = arcade.mine.map((shape) => fitted(shape, 0.68));
const picture = [...grid, ...fox];

function fitted(shape, scale) {
  const margin = (100 * (1 - scale)) / 2;
  return {
    ...shape,
    x: margin + shape.x * scale,
    y: margin + shape.y * scale,
    width: shape.width * scale,
    height: shape.height * scale,
    ...(shape.outline && {
      outline: { ...shape.outline, width: shape.outline.width * scale },
    }),
  };
}

const channelsOf = (color) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));

function isInBox({ width, height, radius = 0 }, x, y, inset = 0) {
  const corner = Math.max(0, Math.min(radius, width / 2, height / 2) - inset);
  const beyond_x = Math.abs(x - width / 2) - (width / 2 - inset - corner);
  const beyond_y = Math.abs(y - height / 2) - (height / 2 - inset - corner);
  if (corner === 0) return beyond_x <= 0 && beyond_y <= 0;
  return Math.hypot(Math.max(beyond_x, 0), Math.max(beyond_y, 0)) <= corner;
}

/** The color a shape has at a point, or null outside it. */
function colorAt(shape, point_x, point_y) {
  const x = point_x - shape.x;
  const y = point_y - shape.y;
  const { width, height } = shape;
  if (shape.kind === 'triangle') {
    if (x < 0 || y < 0 || x > width || y > height) return null;
    const across = { up: y / height, down: 1 - y / height, left: x / width, right: 1 - x / width };
    const is_upright = shape.direction === 'up' || shape.direction === 'down';
    const off_center = is_upright ? Math.abs(x / width - 0.5) : Math.abs(y / height - 0.5);
    return off_center * 2 <= across[shape.direction] ? shape.color : null;
  }
  const turn = (-(shape.turnDegrees ?? 0) * Math.PI) / 180;
  const from_x = x - width / 2;
  const from_y = y - height / 2;
  const turned_x = from_x * Math.cos(turn) - from_y * Math.sin(turn) + width / 2;
  const turned_y = from_x * Math.sin(turn) + from_y * Math.cos(turn) + height / 2;
  if (!isInBox(shape, turned_x, turned_y)) return null;
  const { outline } = shape;
  if (outline && !isInBox(shape, turned_x, turned_y, outline.width)) return outline.color;
  return shape.color;
}

function topColorAt(x, y) {
  for (const shape of picture.toReversed()) {
    const color = colorAt(shape, x, y);
    if (color !== null) return color;
  }
  return GROUND;
}

function draw(size) {
  const rows = Buffer.alloc(size * (size * 3 + 1));
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const sums = [0, 0, 0];
      for (let point = 0; point < POINTS_PER_SIDE ** 2; point++) {
        const x = column + ((point % POINTS_PER_SIDE) + 0.5) / POINTS_PER_SIDE;
        const y = row + (Math.floor(point / POINTS_PER_SIDE) + 0.5) / POINTS_PER_SIDE;
        const channels = channelsOf(topColorAt((x * 100) / size, (y * 100) / size));
        channels.forEach((level, channel) => (sums[channel] += level));
      }
      sums.forEach((sum, channel) => {
        // The first byte of a row names its filter: 0, for none.
        rows[row * (size * 3 + 1) + 1 + column * 3 + channel] = Math.round(
          sum / POINTS_PER_SIDE ** 2,
        );
      });
    }
  }
  return rows;
}

function chunk(name, body) {
  const named = Buffer.concat([Buffer.from(name, 'latin1'), body]);
  const framed = Buffer.alloc(named.length + 8);
  framed.writeUInt32BE(body.length, 0);
  named.copy(framed, 4);
  framed.writeUInt32BE(crc32(named), named.length + 4);
  return framed;
}

function png(size) {
  const heading = Buffer.alloc(13);
  heading.writeUInt32BE(size, 0);
  heading.writeUInt32BE(size, 4);
  // 8 bits a channel, and color type 2: red, green and blue, with no transparency.
  heading.set([8, 2], 8);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', heading),
    chunk('IDAT', deflateSync(draw(size), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync(join(IMAGES, 'icon.png'), png(1024));
writeFileSync(join(IMAGES, 'favicon.png'), png(48));
