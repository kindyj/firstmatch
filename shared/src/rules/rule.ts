/** How a reading is compared with a number. A check that takes no number compares with zero. */
export type Comparison = 'atMost' | 'moreThan' | 'atLeast' | 'lessThan' | 'exactly';

/** What to check, how to compare it, and the number. The vocabulary says which parts it has. */
export type Condition = {
  readonly check: string;
  readonly comparison?: Comparison;
  readonly number?: number;
};

export type Rule = {
  /** "and" needs every condition to hold, "or" needs one. */
  readonly join: 'and' | 'or';
  readonly conditions: readonly Condition[];
  readonly action: string;
};

/** A bot is its rules, in the order it reads them. */
export type Bot = readonly Rule[];
