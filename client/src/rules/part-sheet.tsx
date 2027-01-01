import { describeCheck, type BotLimits } from '@firstmatch/shared';

import { wholeLimits } from '@/saved';
import { Button, Sheet } from '@/ui';

import { AmountChoice } from './amount-choice';
import { deleteCondition, setCheck, setComparison, setNumber, type DraftRule } from './draft';
import type { RulePart } from './editing';
import { LockedList, OfferList } from './offer-list';
import { actionOffers, checkOffers, lockedOffers } from './offers';
import type { RuleEditing } from './use-editing';

type Props = {
  editing: RuleEditing;
  limits: BotLimits;
  /** The room under the field, which the sheet does not go over. */
  maxHeight: number;
};

/** The choices for the one part of the open rule that was pressed. */
export function PartSheet({ editing, limits, maxHeight }: Props) {
  const { drafts, openId, part } = editing;
  const draft = drafts.find(({ id }) => id === openId);
  if (draft === undefined || part === null) return null;
  const close = () => editing.open(draft.id);
  return (
    <Sheet title={titleOf(part, draft, limits)} maxHeight={maxHeight} onClose={close}>
      <Choices part={part} draft={draft} limits={limits} editing={editing} />
    </Sheet>
  );
}

function titleOf(part: RulePart, draft: DraftRule, { vocabulary }: BotLimits): string {
  if (part.kind === 'action') return 'What should it do?';
  if (part.kind === 'join') return 'When does it fit?';
  if (part.kind === 'check') return 'What should it check?';
  const name = describeCheck(vocabulary, draft.conditions[part.conditionIndex]?.check ?? '');
  return `${name[0]?.toUpperCase() ?? ''}${name.slice(1)}…`;
}

type ChoicesProps = Omit<Props, 'maxHeight'> & { part: RulePart; draft: DraftRule };

function Choices({ part, draft, limits, editing }: ChoicesProps) {
  const { vocabulary } = limits;
  // Choosing what to check or to do closes the sheet. A comparison and a number are often set
  // together, so theirs stays until Done.
  const chooseAndClose = (changed: DraftRule) => editing.changeRule(changed, true);
  switch (part.kind) {
    case 'action':
      return (
        <OfferList
          label="What to do"
          offers={actionOffers(vocabulary)}
          chosen={draft.action}
          onChoose={(action) => chooseAndClose({ ...draft, action })}
        />
      );
    case 'join':
      return (
        <OfferList
          label="When it fits"
          offers={[
            { id: 'and', label: 'and: all must fit', pieces: [] },
            { id: 'or', label: 'or: any one is enough', pieces: [] },
          ]}
          chosen={draft.join}
          onChoose={(id) => chooseAndClose({ ...draft, join: id === 'or' ? 'or' : 'and' })}
        />
      );
    case 'check': {
      const { conditionIndex } = part;
      const condition = draft.conditions[conditionIndex];
      return (
        <>
          <OfferList
            label="What to check"
            offers={checkOffers(draft, conditionIndex, vocabulary)}
            chosen={condition?.check ?? null}
            onChoose={(check) => chooseAndClose(setCheck(draft, conditionIndex, check, vocabulary))}
          />
          {condition !== undefined && draft.conditions.length > 1 && (
            <Button
              label="Delete this condition"
              onPress={() => chooseAndClose(deleteCondition(draft, conditionIndex))}
            />
          )}
          <LockedList locked={lockedOffers(limits, wholeLimits)} />
        </>
      );
    }
    case 'amount': {
      const { conditionIndex } = part;
      const condition = draft.conditions[conditionIndex];
      if (condition === undefined) return null;
      return (
        <AmountChoice
          condition={condition}
          vocabulary={vocabulary}
          onCompare={(comparison) =>
            editing.changeRule(setComparison(draft, conditionIndex, comparison, vocabulary))
          }
          onNumber={(number) => editing.changeRule(setNumber(draft, conditionIndex, number))}
        />
      );
    }
  }
}
