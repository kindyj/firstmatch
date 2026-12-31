import type { Side } from './field.ts';

/** Something a person watching would want pointed out. The side is the bot it happened to. */
export type DuelEvent =
  | { readonly kind: 'banked'; readonly side: Side; readonly points: number }
  | { readonly kind: 'knockedOver'; readonly side: Side; readonly spilledItemCount: number };
