export {
  duelChallengeSchema,
  duelSettingsSchema,
  type DuelChallenge,
  type DuelSettings,
} from './challenge.ts';
export { defaultDuelChallenge } from './default-challenge.ts';
export { createDuelVocabulary, duelLimits, type DuelAction, type DuelCheck } from './vocabulary.ts';
export { SIDES, type Side } from './field.ts';
export type { ItemKind } from './state.ts';
export type { DuelEvent } from './event.ts';
export type { BotFrame, Replay, ReplayFrame } from './replay.ts';
export type { BotTally } from './match.ts';
export type { DuelMap } from './map.ts';
export {
  createSeriesMaps,
  playSeries,
  playSeriesOn,
  replayMatch,
  type SeriesBots,
  type SeriesMatch,
  type SeriesOutcome,
} from './series.ts';
export { createRuleReader, type RuleReader, type RuleReading } from './read-rules.ts';
