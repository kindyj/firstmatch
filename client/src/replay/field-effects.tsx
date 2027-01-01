import type { Replay, Side } from '@firstmatch/shared';
import { StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';
import { Words } from '@/ui';

import { landedSquares, trailOf } from './field-events';
import { pointOf, type Place } from './place';

type Props = Place & { replay: Replay; frameIndex: number };

const TRAIL_WIDTH = 4;

/** The way each bot came, under the bots. */
export function Trails({ replay, frameIndex, ...place }: Props) {
  return (
    <>
      <Trail side="right" squares={trailOf(replay, frameIndex, 'right')} {...place} />
      <Trail side="left" squares={trailOf(replay, frameIndex, 'left')} {...place} />
    </>
  );
}

function Trail({ side, squares, ...place }: Place & { side: Side; squares: readonly number[] }) {
  const { field } = useLook();
  const middle = (place.squareSize - TRAIL_WIDTH) / 2;
  return squares.slice(1).map((square, index) => {
    const from = pointOf(square, place);
    const to = pointOf(squares[index] ?? square, place);
    return (
      <View
        key={index}
        style={[
          styles.thing,
          {
            left: Math.min(from.x, to.x) + middle,
            top: Math.min(from.y, to.y) + middle,
            width: Math.abs(from.x - to.x) + TRAIL_WIDTH,
            height: Math.abs(from.y - to.y) + TRAIL_WIDTH,
            opacity: 0.6 - index * 0.1,
            backgroundColor: field[side === 'left' ? 'mine' : 'rival'],
          },
        ]}
      />
    );
  });
}

/** What came of this turn: where spilled items landed, and how much was spilled or banked. */
export function Happenings({ replay, frameIndex, ...place }: Props) {
  const { colors, field } = useLook();
  const frame = replay.frames[frameIndex];
  if (frame === undefined) return null;
  const { squareSize } = place;
  return (
    <>
      {landedSquares(replay, frameIndex).map((square) => {
        const { x, y } = pointOf(square, place);
        return (
          <View
            key={square}
            style={[
              styles.thing,
              styles.landed,
              {
                left: x + 1,
                top: y + 1,
                width: squareSize - 2,
                height: squareSize - 2,
                borderColor: field.shield,
              },
            ]}
          />
        );
      })}
      {frame.events.map((event) => {
        const { x, y } = pointOf(frame.bots[event.side].square, place);
        const isLeftHalf = x < (squareSize * place.fieldSizeSquares) / 2;
        // Beside the bot, towards the middle of the field, where there is always room.
        const side = isLeftHalf
          ? { left: x + squareSize + 2 }
          : { right: squareSize * place.fieldSizeSquares - x + 2 };
        return (
          <View key={`${event.kind} ${event.side}`}>
            {event.kind === 'knockedOver' && (
              <View style={[styles.thing, { left: x, top: y }]}>
                <Burst squareSize={squareSize} />
              </View>
            )}
            <View
              style={[
                styles.thing,
                styles.label,
                side,
                { top: y + (squareSize - 20) / 2, backgroundColor: colors.accent },
              ]}
            >
              <Words isBold size="tiny" tone="on_accent" allowFontScaling={false} numberOfLines={1}>
                {event.kind === 'banked' ? `+${event.points}` : `spill ${event.spilledItemCount}`}
              </Words>
            </View>
          </View>
        );
      })}
    </>
  );
}

const RAYS = 8;

/** Bars that burst out of a bot as it is hit. */
function Burst({ squareSize }: { squareSize: number }) {
  const { field } = useLook();
  const middle = squareSize / 2;
  return Array.from({ length: RAYS }, (_, index) => {
    const turnDegrees = (index + 0.5) * (360 / RAYS);
    return (
      <View
        key={index}
        style={[
          styles.thing,
          {
            left: middle - 1.5,
            top: middle - 4,
            width: 3,
            height: 8,
            backgroundColor: field.shield,
            transform: [{ rotate: `${turnDegrees}deg` }, { translateY: -squareSize * 0.55 }],
          },
        ]}
      />
    );
  });
}

const styles = StyleSheet.create({
  thing: { position: 'absolute' },
  landed: { borderWidth: 2, borderStyle: 'dashed' },
  label: { height: 20, paddingHorizontal: 5, justifyContent: 'center' },
});
