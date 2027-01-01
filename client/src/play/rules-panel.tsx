import { describeCheck, type BotLimits } from '@firstmatch/shared';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { nextRival } from '@/progress';
import { Legend, type Verdict } from '@/replay';
import { RuleList, type RuleEditing } from '@/rules';
import { useGame, wholeLimits } from '@/saved';
import { useLook } from '@/theme';
import { Button, UnsavedNotice, Words } from '@/ui';

import type { GuideStep } from './first-run';
import { Guide } from './guide';
import type { Opponent } from './opponent';
import { SeriesReport } from './series-report';
import type { News, SeriesRun } from './series-run';
import type { useListScroll } from './use-list-scroll';

/** The line above the rules that tells a new player what to press. */
const HINT_HEIGHT = 30;

type Props = {
  run: SeriesRun;
  opponent: Opponent;
  limits: BotLimits;
  editing: RuleEditing;
  notes: readonly Verdict[];
  ruleNumbers: readonly number[];
  news: News | null;
  guide: { step: GuideStep; onSkip: () => void };
  hasActionsInRule: boolean;
  scroll: ReturnType<typeof useListScroll>;
  onShow: (matchIndex: number) => void;
};

/** What scrolls under the field: the rules, and then all that is known of the series. */
export function RulesPanel(props: Props) {
  const { run, opponent, limits, editing, notes, ruleNumbers, news, guide, scroll, onShow } = props;
  const { hasActionsInRule } = props;
  const router = useRouter();
  const { drafts, openId } = editing;
  const rulesLeft = limits.maxRules - drafts.length;
  const isBeaten = useGame().game.defeatedRivalIds.includes(opponent.id);
  return (
    <>
      <UnsavedNotice />
      {news !== null && <NewsBox name={opponent.name} unlockedChecks={news.unlockedChecks} />}
      <Guide {...guide} />
      <View onLayout={scroll.onListLayout} style={styles.rules}>
        <RuleList
          editing={editing}
          limits={limits}
          hasActionsInRule={hasActionsInRule}
          notes={notes}
          onDragging={scroll.setIsDragging}
          onPlace={(place) => {
            scroll.setPlace(place);
            if (place.id === openId)
              scroll.bringInSight(place.id, guide.step === 'over' ? 0 : HINT_HEIGHT);
          }}
        />
      </View>
      {drafts.length === 0 && (
        <Words tone="danger">Your bot has no rules, so it stands still.</Words>
      )}
      {rulesLeft > 0 ? (
        <Button
          label={`Add a rule, ${rulesLeft} left`}
          isDisabled={guide.step !== 'over'}
          onPress={editing.add}
        />
      ) : (
        <Words isCentered size="small" tone="quiet">
          {`A bot has at most ${limits.maxRules} rules.`}
        </Words>
      )}
      <Words size="small" tone="quiet">
        Read from the top, every turn. The first rule that fits and can be done wins.
      </Words>
      {isBeaten && news === null && <NextRival />}
      <Button label="Bot code: send or load a bot" onPress={() => router.push('/code')} />
      <SeriesReport run={run} opponent={opponent} ruleNumbers={ruleNumbers} onShow={onShow} />
      <Legend />
    </>
  );
}

/** The way on: to the next rival, or to all of them once every one is beaten. */
function NextRival() {
  const router = useRouter();
  const next = nextRival(useGame().game.defeatedRivalIds);
  if (next === null) {
    return <Button isSnug label="Your rivals" onPress={() => router.dismissTo('/home')} />;
  }
  return (
    <Button
      isSnug
      label={`Next: ${next.name}`}
      onPress={() => router.replace({ pathname: '/play/[rivalId]', params: { rivalId: next.id } })}
    />
  );
}

type NewsBoxProps = { name: string; unlockedChecks: readonly string[] };

/** What beating a rival for the first time opened, and the way on. */
function NewsBox({ name, unlockedChecks }: NewsBoxProps) {
  const { colors, shape } = useLook();
  const checks = unlockedChecks.map((check) => describeCheck(wholeLimits.vocabulary, check));
  return (
    <View
      style={[
        styles.news,
        {
          borderColor: colors.highlight,
          borderRadius: Math.min(shape.cornerRadius, 14),
          backgroundColor: colors.raised,
        },
      ]}
    >
      <View role="status" style={styles.words}>
        <Words size="small">
          {checks.length > 0 ? `${name} is beaten. You can now check` : `${name} is beaten.`}
        </Words>
        {checks.map((check) => (
          <Words key={check} isBold size="small" tone="mine">
            {check}
          </Words>
        ))}
      </View>
      <NextRival />
    </View>
  );
}

const styles = StyleSheet.create({
  // Above what follows it, so that a rule is seen while it is dragged past the end of the list.
  rules: { zIndex: 1 },
  news: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderWidth: 2 },
  words: { flex: 1 },
});
