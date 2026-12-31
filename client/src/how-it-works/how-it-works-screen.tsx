import { SITE } from '@firstmatch/shared';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { PieceTile, type PieceName } from '@/art';
import { practiceSettings } from '@/saved';
import { Card, Screen, Words } from '@/ui';

export const howItWorksMetadata = () => ({ title: `How it works | ${SITE.name}` });

export function HowItWorksScreen() {
  const { turnCount, mapCount, maxRules, bagCapacityWeight, turnipPoints, goldPoints, stunTurns } =
    practiceSettings;
  return (
    <Screen title="How it works">
      <Part heading="You write, the bot plays">
        <Words>
          You set rules and never steer. Each turn your bot reads its rules from the top and follows
          the first one that fits and can be done.
        </Words>
        <Words>Write rules, watch the match, see which rule fired, change one rule.</Words>
      </Part>
      <Part heading="A rule">
        <Words>
          A rule says what to check, how to compare it, a number, and what to do then. For example:
          if my bag holds at least 3, go home.
        </Words>
        <Words>{`A bot has at most ${maxRules} rules. That is the same for everyone.`}</Words>
      </Part>
      <Part heading="The duel">
        <Fact piece="mine">
          Your bot always starts at the bottom left, the rival at the top right.
        </Fact>
        <Fact piece="turnip">{`A turnip is worth ${pointsOf(turnipPoints)}.`}</Fact>
        <Fact piece="gold">{`Gold is worth ${pointsOf(goldPoints)}.`}</Fact>
        <Fact piece="myHome">
          Items score only once they are carried home. A bot is safe on its own home.
        </Fact>
        <Fact piece="rock">Nobody can walk through a rock.</Fact>
        <Fact piece="rival">
          {`When two bots collide, the one carrying more is knocked over. It spills its bag and sits out ${stunTurns} turns.`}
        </Fact>
        <Words>{`A bag holds ${bagCapacityWeight}. A match lasts ${turnCount} turns.`}</Words>
      </Part>
      <Part heading="Rivals">
        <Words>
          {`A series is ${mapCount} matches, each on its own map. Win more than you lose and the rival is beaten: the next one opens, and your rules can check something new.`}
        </Words>
      </Part>
    </Screen>
  );
}

const pointsOf = (points: number) => (points === 1 ? '1 point' : `${points} points`);

function Part({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <Card>
      <Words role="heading" size="heading">
        {heading}
      </Words>
      {children}
    </Card>
  );
}

function Fact({ piece, children }: { piece: PieceName; children: string }) {
  return (
    <View style={styles.fact}>
      <PieceTile name={piece} size={34} />
      <Words style={styles.words}>{children}</Words>
    </View>
  );
}

const styles = StyleSheet.create({
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  words: { flex: 1 },
});
