import type { BotFrame, Replay, Side } from '@firstmatch/shared';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { Piece, type PieceName } from '@/art';
import { useLook } from '@/theme';
import { Words } from '@/ui';

type Props = {
  replay: Replay;
  frameIndex: number;
  /** The width and height of the field on the screen. */
  size: number;
  /** How long a step takes to draw, or 0 to jump. */
  stepDurationMs: number;
};

/** The field as it stands in one frame of a replay. */
export function Field({ replay, frameIndex, size, stepDurationMs }: Props) {
  const { field } = useLook();
  const { fieldSizeSquares, homes, rocks } = replay;
  const frame = replay.frames[frameIndex];
  // Whole pixels, or thin gaps show between the squares.
  const squareSize = Math.floor((size - FRAME_WIDTH * 2) / fieldSizeSquares);
  if (frame === undefined) return null;
  const place = { squareSize, fieldSizeSquares };
  const { left, right } = frame.bots;

  return (
    <View
      role="img"
      aria-label={`The field. You have ${left.score}, the rival has ${right.score}.`}
      style={[
        styles.field,
        {
          width: squareSize * fieldSizeSquares + FRAME_WIDTH * 2,
          height: squareSize * fieldSizeSquares + FRAME_WIDTH * 2,
          borderColor: field.frame,
        },
      ]}
    >
      <Squares {...place} />
      <Things squares={[homes.left]} name="myHome" {...place} />
      <Things squares={[homes.right]} name="rivalHome" {...place} />
      <Things squares={rocks} name="rock" {...place} />
      <Things squares={frame.turnips} name="turnip" {...place} />
      <Things squares={frame.gold} name="gold" {...place} />
      <MovingBot side="right" bot={right} stepDurationMs={stepDurationMs} {...place} />
      <MovingBot side="left" bot={left} stepDurationMs={stepDurationMs} {...place} />
    </View>
  );
}

const FRAME_WIDTH = 3;

type Place = { squareSize: number; fieldSizeSquares: number };

function pointOf(square: number, { squareSize, fieldSizeSquares }: Place) {
  return {
    x: (square % fieldSizeSquares) * squareSize,
    y: Math.floor(square / fieldSizeSquares) * squareSize,
  };
}

function Squares({ squareSize, fieldSizeSquares }: Place) {
  const { field } = useLook();
  return Array.from({ length: fieldSizeSquares ** 2 }, (_, square) => {
    const { x, y } = pointOf(square, { squareSize, fieldSizeSquares });
    const row = Math.floor(square / fieldSizeSquares);
    return (
      <View
        key={square}
        style={[
          styles.square,
          {
            left: x,
            top: y,
            width: squareSize,
            height: squareSize,
            borderColor: field.line,
            backgroundColor: row % 2 === 0 ? field.ground : field.other,
          },
        ]}
      />
    );
  });
}

type ThingsProps = Place & { squares: readonly number[]; name: PieceName };

function Things({ squares, name, ...place }: ThingsProps) {
  const isHome = name === 'myHome' || name === 'rivalHome';
  const size = place.squareSize * (isHome ? 0.96 : name === 'rock' ? 0.86 : 0.66);
  const inset = (place.squareSize - size) / 2;
  return squares.map((square) => {
    const { x, y } = pointOf(square, place);
    return (
      <View key={square} style={[styles.thing, { left: x + inset, top: y + inset }]}>
        <Piece name={name} size={size} />
      </View>
    );
  });
}

type MovingBotProps = Place & { side: Side; bot: BotFrame; stepDurationMs: number };

/** A bot, drawn sliding from the square it was on. */
function MovingBot({ side, bot, stepDurationMs, squareSize, fieldSizeSquares }: MovingBotProps) {
  const { field } = useLook();
  const { x, y } = pointOf(bot.square, { squareSize, fieldSizeSquares });
  const [position] = useState(() => new Animated.ValueXY({ x, y }));

  useEffect(() => {
    if (stepDurationMs === 0) {
      position.setValue({ x, y });
      return;
    }
    const slide = Animated.timing(position, {
      toValue: { x, y },
      duration: stepDurationMs,
      easing: Easing.linear,
      // The website has no native driver, and warns when it is asked for one.
      useNativeDriver: Platform.OS !== 'web',
    });
    slide.start();
    return () => slide.stop();
  }, [position, x, y, stepDurationMs]);

  const color = side === 'left' ? field.mine : field.rival;
  const isStunned = bot.state === 'stunned';
  return (
    <Animated.View
      style={[
        styles.thing,
        {
          width: squareSize,
          height: squareSize,
          transform: [{ translateX: position.x }, { translateY: position.y }],
        },
      ]}
    >
      {bot.state === 'shielded' && (
        <View
          style={[styles.shield, { borderRadius: squareSize / 2, borderColor: field.shield }]}
        />
      )}
      <View style={[styles.bot, isStunned && styles.stunned]}>
        <Piece name={side === 'left' ? 'mine' : 'rival'} size={squareSize * 0.92} />
      </View>
      {bot.bag.length > 0 && (
        <View style={[styles.bag, { backgroundColor: color }]}>
          <Words isBold isCentered size="small" style={styles.bagCount}>
            {bot.bag.length}
          </Words>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  field: { borderWidth: FRAME_WIDTH, alignSelf: 'center', overflow: 'hidden' },
  square: { position: 'absolute', borderWidth: StyleSheet.hairlineWidth },
  thing: { position: 'absolute', left: 0, top: 0 },
  bot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stunned: { opacity: 0.55, transform: [{ rotate: '90deg' }] },
  shield: { position: 'absolute', top: -2, right: -2, bottom: -2, left: -2, borderWidth: 2 },
  bag: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  bagCount: { color: '#05060d', fontSize: 12, lineHeight: 16 },
});
