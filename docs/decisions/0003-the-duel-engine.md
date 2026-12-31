# 0003: The duel engine

**These are the builder's choices, made while building the engine on 2026-12-31. The owner has not decided any of them.** Each can be changed. What the owner did decide is in `0001-the-game.md`.

## What three rules mean

- **"Always" stands alone in its rule.** "Always and the rival is near" is refused. Joined by "and" it adds nothing, and joined by "or" it makes the other conditions meaningless.
- **"Go to the nearest turnip" never means gold.** Gold has its own action. In the discarded prototype the turnip action also went for gold.
- **"Run from the rival" cannot be done when no square is farther from the rival.** That happens when the bot is cornered, or when the rival is safe at its home. The bot then reads on to the next rule that fits.

## How a duel plays

`0001-the-game.md` says only that two bots collect items and carry them home. The rest was chosen here:

- **The bot carrying less knocks over the one carrying more.** They collide when both want the same square, and also when each wants the other's square.
- **Bots carrying the same weight pass each other,** and so do two bots when either is shielded. When both want the same free square, chance decides which one gets it. When one bot stays on its square and the other wants that square, and they carry the same weight or either is shielded, both stay where they are.
- **A knocked over bot's bag spills on the nearest free squares.** An item that finds no free square is lost. Nothing spills on the bot's own home or under the bot that knocked it over. The square the knocked over bot stands on is skipped too.
- **A bot is safe on its home.** The rival can never enter it.
- **Only banked items count.** What is still in a bag when the match ends is worth nothing.
- **Something that is not there is farther than any number.** "The nearest gold is not within 4 steps" holds when there is no gold, and "the rival is not within 4 steps" holds when the rival is at its home.

## The default duel

The first settings came from the prototype and failed the gate described below. The strongest bot beat 92% of the strong bots, and collecting while ignoring the rival was nearly unbeatable. The changed settings make robbing the rival worth doing.

| Setting                        | First | Now |
| ------------------------------ | ----- | --- |
| Field, squares on a side       | 11    | 9   |
| What a bag holds, in weight    | 5     | 8   |
| Pairs of turnips at the start  | 8     | 4   |
| Pairs of gold at the start     | 1     | 0   |
| Weight of gold                 | 2     | 1   |
| Chance of regrowth each turn   | 20%   | 10% |
| Share of regrowth that is gold | 15%   | 20% |
| Turns stunned                  | 2     | 5   |
| Turns shielded                 | 4     | 3   |

A match is 120 turns and a series is 21 maps. A bot has at most 8 rules, with at most 3 conditions in each. There are 5 pairs of rocks. A turnip is worth 1 point and weighs 1, and gold is worth 3 points. All of it is in `shared/src/duel/default-challenge.ts`.

## The gate's limits

`0001-the-game.md` asks for a gate and does not set its limits. A challenge is rejected in either of these cases:

- The strongest bot beats more than 90% of the other bots in the top half of the search's final tournament.
- A bot of at most two rules places in the top quarter.

The limits were not loosened to get a pass.

## What was measured

**How the settings were picked:** about 200 random settings were searched, then 16 variations of the best with 3 seeds each. An earlier pick passed 3 of 3 small searches and then only 2 of 6 full ones, so passing small searches proves little.

**The final settings passed every search run on them:**

- 3 of 3 small searches, which were used to choose them. The strongest bot beat 73%, 82% and 64% of the strong bots.
- 4 of 4 full searches on seeds not used to choose them: 33%, 75%, 75% and 67%.
- 3 of 3 runs of the report:

| Report seed | Strongest bot                | Strong bots it beats | Best place of a bot of at most two rules | Gate     |
| ----------- | ---------------------------- | -------------------- | ---------------------------------------- | -------- |
| 1           | found by the search, 6 rules | 67%                  | 21 of 25                                 | accepted |
| 2           | Heckler, 4 rules             | 50%                  | 20 of 25                                 | accepted |
| 3           | Heckler, 4 rules             | 50%                  | 21 of 25                                 | accepted |

**The practice rivals:** share of matches won, row against column, over 101 maps with seed 1.

|             | Banker | Heckler | Hoarder | Mugger | Nervy | Nibbler | Plodder | Magpie |
| ----------- | ------ | ------- | ------- | ------ | ----- | ------- | ------- | ------ |
| **Banker**  | -      | 72%     | 32%     | 94%    | 65%   | 99%     | 91%     | 99%    |
| **Heckler** | 28%    | -       | 77%     | 72%    | 82%   | 91%     | 95%     | 98%    |
| **Hoarder** | 68%    | 23%     | -       | 28%    | 89%   | 91%     | 97%     | 94%    |
| **Mugger**  | 6%     | 28%     | 72%     | -      | 61%   | 79%     | 92%     | 73%    |
| **Nervy**   | 35%    | 18%     | 11%     | 39%    | -     | 95%     | 83%     | 90%    |
| **Nibbler** | 1%     | 9%      | 9%      | 21%    | 5%    | -       | 61%     | 52%    |
| **Plodder** | 9%     | 5%      | 3%      | 8%     | 17%   | 39%     | -       | 64%    |
| **Magpie**  | 1%     | 2%      | 6%      | 27%    | 10%   | 48%     | 36%     | -      |

No rival beats all the others. Banker beats Heckler, Heckler beats Hoarder and Hoarder beats Banker.

`npm run search -- --seed 2` prints the report for a seed. It takes about three minutes, so it is not part of `npm test`. The numbers above were measured on Node 22. Seed 1 was run again on Node 26 and gave the same ones.

## What the numbers do not show

- **Whether the duel is fun,** or whether the rivals are the right difficulty for a person. Only playtesting shows that.
- **That no stronger bot exists.** The search has a budget, and another seed can give another verdict on a borderline challenge.
- **That short bots are weak.** Three-rule bots found by the search placed 5th and 6th of 25. The gate asks only about bots of at most two rules.
- **A clear best bot.** The top ten are within about 4 to 10 points of each other.
