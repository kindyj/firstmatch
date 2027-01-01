import type { BotLimits } from '@firstmatch/shared';
import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';
import { Words } from '@/ui';

import { finishedRule, moveDraft, type DraftRule } from './draft';
import { dropIndex, type RowPlace } from './drag';
import { DragBars } from './drag-bars';
import { OpenRule } from './open-rule';
import { ClosedRule, Note, RuleRow, type RuleNote } from './rule-row';
import { sentenceOf } from './sentence';
import type { RuleEditing } from './use-editing';

type Props = {
  editing: RuleEditing;
  limits: BotLimits;
  /** Whether the open rule holds its own buttons, where they have no place above the list. */
  hasActionsInRule: boolean;
  /** What became of each finished rule on the turn in front, or none while that is not known. */
  notes: readonly RuleNote[];
  onDragging: (isDragging: boolean) => void;
  /** Told where each rule lies in the list, so that one can be brought in sight. */
  onPlace: (place: RowPlace) => void;
};

const UNFINISHED: RuleNote = { kind: 'unfinished', words: 'Unfinished', found: 'not played' };

/** The whole bot in its order. While a rule is open, every rule can be dragged by its bars. */
export function RuleList(props: Props) {
  const { editing, limits, hasActionsInRule, notes, onDragging, onPlace } = props;
  const { colors } = useLook();
  const { drafts, openId } = editing;
  const places = useRef(new Map<number, RowPlace>());
  const [drag, setDrag] = useState<{ id: number; distance: number } | null>(null);
  const [widestWord, setWidestWord] = useState(0);
  const rows = () => drafts.flatMap(({ id }) => places.current.get(id) ?? []);

  const moveTo = (id: number, toIndex: number) =>
    editing.changeList(moveDraft(drafts, id, toIndex));
  const endDrag = () => {
    setDrag(null);
    onDragging(false);
  };

  let finishedCount = 0;
  return (
    <View style={styles.list}>
      {/* The longest word said beside a rule, out of sight: the column is made to fit it, in any
          font and at any text size. One point is added, since the website rounds what it measures. */}
      <View
        aria-hidden
        onLayout={({ nativeEvent }) => setWidestWord(nativeEvent.layout.width + 1)}
        style={styles.measure}
      >
        <Words isBold size="tiny">
          {UNFINISHED.words}
        </Words>
      </View>
      {drafts.map((draft, index) => {
        const isFinished = finishedRule(draft) !== null;
        const note = isFinished ? (notes[finishedCount] ?? null) : UNFINISHED;
        if (isFinished) finishedCount++;
        const isHeld = drag?.id === draft.id;
        return (
          <View
            key={draft.id}
            onLayout={({ nativeEvent: { layout } }) => {
              const place = { id: draft.id, top: layout.y, height: layout.height };
              places.current.set(draft.id, place);
              onPlace(place);
            }}
            style={isHeld && [styles.held, { transform: [{ translateY: drag.distance }] }]}
          >
            <Rule
              draft={draft}
              index={index}
              limits={limits}
              editing={editing}
              hasActionsInRule={hasActionsInRule}
              noteWidth={Math.max(LEAST_NOTE_WIDTH, widestWord)}
              note={openId === null ? note : null}
              bars={
                openId === null ? null : (
                  <DragBars
                    ruleNumber={index + 1}
                    onDrag={(distance) => {
                      setDrag({ id: draft.id, distance });
                      onDragging(true);
                    }}
                    onDrop={(distance) => {
                      moveTo(draft.id, dropIndex(rows(), draft.id, distance));
                      endDrag();
                    }}
                    onCancel={endDrag}
                    onStep={(direction) => moveTo(draft.id, index + direction)}
                  />
                )
              }
            />
          </View>
        );
      })}
      {drag !== null && (
        <View
          style={[styles.target, { top: targetTop(rows(), drag), backgroundColor: colors.accent }]}
        />
      )}
    </View>
  );
}

/** Where the line stands that shows the place a dragged rule would take. */
function targetTop(rows: readonly RowPlace[], { id, distance }: { id: number; distance: number }) {
  const others = rows.filter((row) => row.id !== id);
  const next = others[dropIndex(rows, id, distance)];
  const last = others.at(-1);
  if (next !== undefined) return next.top - (GAP + TARGET_HEIGHT) / 2;
  return last === undefined ? 0 : last.top + last.height + (GAP - TARGET_HEIGHT) / 2;
}

type RuleProps = Pick<Props, 'editing' | 'limits' | 'hasActionsInRule'> & {
  noteWidth: number;
  draft: DraftRule;
  index: number;
  note: RuleNote | null;
  bars: ReactNode;
};

function Rule({ draft, index, limits, editing, hasActionsInRule, ...others }: RuleProps) {
  const { note, noteWidth, bars } = others;
  const isOpen = draft.id === editing.openId;
  const isFinished = finishedRule(draft) !== null;
  const isFired = note?.kind === 'fired';
  const sentence = sentenceOf(draft, index === 0, limits.vocabulary);
  const words = `Change rule ${index + 1}: ${sentence.lead}${sentence.when}${sentence.then}`;
  const said = note === null ? '' : `. ${note.words} ${note.found}`.trimEnd();
  return (
    <RuleRow
      ruleNumber={index + 1}
      isOpen={isOpen}
      isFired={isFired}
      isFaded={note?.kind === 'notRead'}
      beside={bars ?? <Note note={note} width={noteWidth} />}
    >
      {isOpen || !isFinished ? (
        <OpenRule
          draft={draft}
          index={index}
          limits={limits}
          editing={editing}
          hasActionsInRule={hasActionsInRule}
        />
      ) : (
        <ClosedRule
          sentence={sentence}
          isFired={isFired}
          label={`${words}${said}`}
          onPress={() => editing.open(draft.id)}
        />
      )}
    </RuleRow>
  );
}

const LEAST_NOTE_WIDTH = 72;
const GAP = 4;
const TARGET_HEIGHT = 4;

const styles = StyleSheet.create({
  list: { gap: GAP },
  measure: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
  held: { zIndex: 1 },
  target: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: TARGET_HEIGHT,
    pointerEvents: 'none',
    zIndex: 2,
  },
});
