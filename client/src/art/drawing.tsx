import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useLook } from '@/theme';

import { iconOf, type IconName } from './icons';
import { pieceSets } from './piece-sets';
import type { Direction, Picture, PieceName, Shape } from './shape';

type DrawingProps = { picture: Picture; size: number };

/** Draws a picture at a size. It says nothing to a screen reader: the words beside it do. */
export function Drawing({ picture, size }: DrawingProps) {
  return (
    <View aria-hidden style={{ width: size, height: size, pointerEvents: 'none' }}>
      {picture.map((shape, index) => (
        <View key={index} style={[styles.shape, styleOf(shape, size / 100)]} />
      ))}
    </View>
  );
}

function styleOf(shape: Shape, scale: number): ViewStyle {
  const place = { left: shape.x * scale, top: shape.y * scale };
  const width = shape.width * scale;
  const height = shape.height * scale;
  if (shape.kind === 'triangle') {
    return { ...place, ...triangleStyle(shape.direction, shape.color, width, height) };
  }
  return {
    ...place,
    width,
    height,
    backgroundColor: shape.color,
    borderRadius: (shape.radius ?? 0) * scale,
    ...(shape.outline && {
      borderWidth: shape.outline.width * scale,
      borderColor: shape.outline.color,
    }),
    ...(shape.turnDegrees !== undefined && {
      transform: [{ rotate: `${shape.turnDegrees}deg` }],
    }),
  };
}

/** A box of no size whose one border is seen, cut slanting by the two clear ones beside it. */
function triangleStyle(
  direction: Direction,
  color: string,
  width: number,
  height: number,
): ViewStyle {
  const clear = 'transparent';
  if (direction === 'up' || direction === 'down') {
    const sides = {
      borderLeftWidth: width / 2,
      borderRightWidth: width / 2,
      borderLeftColor: clear,
      borderRightColor: clear,
    };
    return direction === 'up'
      ? { ...sides, borderBottomWidth: height, borderBottomColor: color }
      : { ...sides, borderTopWidth: height, borderTopColor: color };
  }
  const ends = {
    borderTopWidth: height / 2,
    borderBottomWidth: height / 2,
    borderTopColor: clear,
    borderBottomColor: clear,
  };
  return direction === 'left'
    ? { ...ends, borderRightWidth: width, borderRightColor: color }
    : { ...ends, borderLeftWidth: width, borderLeftColor: color };
}

/** Something on the field, as the chosen theme draws it. */
export function Piece({ name, size }: { name: PieceName; size: number }) {
  return <Drawing picture={pieceSets[useLook().themeId][name]} size={size} />;
}

/** The same beside words, on a piece of the field: a white turnip is not seen on a light screen. */
export function PieceTile({ name, size }: { name: PieceName; size: number }) {
  const { field } = useLook();
  return (
    <View style={[styles.tile, { backgroundColor: field.ground }]}>
      <Piece name={name} size={size} />
    </View>
  );
}

export function Icon({ name, color, size }: { name: IconName; color: string; size: number }) {
  return <Drawing picture={iconOf(name, color)} size={size} />;
}

const styles = StyleSheet.create({
  tile: { padding: 4, borderRadius: 4 },
  shape: { position: 'absolute', width: 0, height: 0, borderStyle: 'solid' },
});
