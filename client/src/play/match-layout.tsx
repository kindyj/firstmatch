import { useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLUMN_WIDTH, fieldSizeFor } from '@/replay';
import { THUMB } from '@/ui';

import {
  SENTENCE_HEIGHT,
  StageControls,
  StageField,
  StageTop,
  type StageProps,
} from './match-stage';
import type { useListScroll } from './use-list-scroll';

type Props = {
  header: ReactNode;
  stage: StageProps;
  /** What can be done with the open rule, or null. It takes the place of the controls. */
  actions: ReactNode;
  isLow: boolean;
  scroll: ReturnType<typeof useListScroll>;
  /** The choices for a part of a rule, given the room under the field. */
  sheet: (maxHeight: number) => ReactNode;
  children: ReactNode;
};

/** The least of the rules that is seen under the field without scrolling. */
const LEAST_LIST_HEIGHT = 190;
/** On a screen lower than this at the normal text size, all of it scrolls. */
const LOW_SCREEN = 560;
const LOW_SHEET_SHARE = 0.7;
const GAP = 6;
const SIDES = 16;

/** Whether the screen is too low for the field to stay in sight, so that all of it scrolls. */
export function useIsLow(): boolean {
  const { height, fontScale } = useWindowDimensions();
  return height / fontScale < LOW_SCREEN;
}

/** The field on top, always in sight, and the rules scrolling under it. */
export function MatchLayout({ header, stage, actions, isLow, scroll, sheet, children }: Props) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [aboveHeight, setAboveHeight] = useState(0);
  const [belowHeight, setBelowHeight] = useState(0);
  // Until all around it was measured, there is no telling how much room the field has.
  const isMeasured = room.height > 0 && aboveHeight > 0 && belowHeight > 0;
  const size = fieldSizeFor({
    width: room.width - (SIDES + COLUMN_WIDTH + 4) * 2,
    height: room.height,
    otherHeight: aboveHeight + belowHeight + GAP * 3 + (isLow ? 0 : LEAST_LIST_HEIGHT),
  });

  const top = (
    <View style={styles.stage}>
      <View onLayout={heightTo(setAboveHeight)} style={styles.above}>
        {header}
        <StageTop run={stage.run} onShow={stage.onShow} />
      </View>
      {isMeasured && <StageField {...stage} size={size} />}
      {actions === null ? (
        <View onLayout={heightTo(setBelowHeight)} style={styles.below}>
          <StageControls {...stage} />
        </View>
      ) : (
        // Where the sentence comes back once the rule is closed. The second press of a double one on
        // "Done" so lands on words, and not on another rule.
        !isLow && <View style={styles.actions}>{actions}</View>
      )}
    </View>
  );
  const fieldBottom = insets.top + aboveHeight + size + GAP * 2;
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) =>
        setRoom({ width: layout.width, height: layout.height })
      }
      style={styles.page}
    >
      {!isLow && top}
      <ScrollView
        {...scroll.scrollProps}
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        {isLow && top}
        {children}
      </ScrollView>
      {sheet(isLow ? windowHeight * LOW_SHEET_SHARE : windowHeight - fieldBottom)}
    </View>
  );
}

const heightTo =
  (set: (height: number) => void) =>
  ({ nativeEvent }: LayoutChangeEvent) =>
    set(nativeEvent.layout.height);

const styles = StyleSheet.create({
  page: { flex: 1 },
  stage: { paddingHorizontal: SIDES, gap: GAP },
  above: { gap: 2 },
  below: { gap: 2 },
  // Its buttons end where the sentence ends, a little above which they begin.
  actions: { marginTop: SENTENCE_HEIGHT - THUMB },
  scroll: { flex: 1 },
  content: { paddingHorizontal: SIDES, paddingTop: 6, paddingBottom: 28, gap: 8 },
});
