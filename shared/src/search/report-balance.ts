import { parseArgs } from 'node:util';
import { createDuelVocabulary, createSeriesMaps, defaultDuelChallenge } from '../duel/index.ts';
import { rivals } from '../rivals/index.ts';
import { type Bot, describeRule, encodeBot } from '../rules/index.ts';
import { judgeChallenge } from './gate.ts';
import { searchChallenge, type SearchBudget } from './search.ts';
import { playTournament, type Standing } from './tournament.ts';

/* Prints how balanced the default duel is: npm run search -- --seed 2 --generations 30 */

const { values: options } = parseArgs({
  options: {
    seed: { type: 'string', default: '1' },
    islands: { type: 'string', default: '4' },
    generations: { type: 'string', default: '30' },
    population: { type: 'string', default: '40' },
  },
});
const seed = Number(options.seed);
const budget: SearchBudget = {
  islandCount: Number(options.islands),
  generationCount: Number(options.generations),
  populationSize: Number(options.population),
  mapsPerSeries: 5,
  finalistsPerIsland: 3,
  finalMapCount: 151,
  spreadCount: 12,
};
const { name, settings } = defaultDuelChallenge;
const vocabulary = createDuelVocabulary(settings);
const percent = (share: number) => `${Math.round(share * 100)}%`.padStart(4);

function print(line = ''): void {
  process.stdout.write(`${line}\n`);
}

function printTable(standings: readonly Standing[]): void {
  const names = standings.map((standing) => standing.name);
  print(`${''.padEnd(12)} all  ${names.map((column) => column.slice(0, 4).padStart(4)).join(' ')}`);
  for (const { name: rowName, winShare, winShares } of standings) {
    const cells = names.map((column) =>
      column === rowName ? '   -' : percent(winShares[column] ?? 0),
    );
    print(`${rowName.padEnd(12)}${percent(winShare)}  ${cells.join(' ')}`);
  }
}

function printBot(bot: Bot): void {
  for (const [index, rule] of bot.entries()) {
    print(`  ${index + 1}. ${describeRule(vocabulary, rule)}`);
  }
  print(`  ${encodeBot(vocabulary, bot)}`);
}

print(`${name}, search seed ${seed}`);
print(JSON.stringify(settings));

print('\nBuilt-in rivals, share of matches won (row against column) on 101 maps');
printTable(
  playTournament(settings, createSeriesMaps({ ...settings, mapCount: 101 }, seed), rivals),
);

const report = searchChallenge(defaultDuelChallenge, { pool: rivals, budget, seed });
print('\nFinal standings of the search');
for (const [index, { name: contender, winShare, bot, winShares }] of report.standings.entries()) {
  const place = `${index + 1}.`.padStart(3);
  const others = Object.values(winShares);
  const beatenCount = others.filter((share) => share > 0.5).length;
  print(
    `${place} ${contender.padEnd(12)}${percent(winShare)}  ${bot.length} rules  beats ${beatenCount} of ${others.length}`,
  );
}
print(`\nStrongest: ${report.strongest.name}`);
printBot(report.strongest.bot);
const twoRuleBest = report.standings.find(({ bot }) => bot.length <= 2);
if (twoRuleBest) {
  print(`\nBest bot of at most two rules: ${twoRuleBest.name}`);
  printBot(twoRuleBest.bot);
}
print(`\nSpread, share won: ${report.spread.map(({ winShare }) => percent(winShare)).join(' ')}`);
print(`\nGate: ${JSON.stringify(judgeChallenge(report.standings), null, 2)}`);
