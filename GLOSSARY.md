# Glossary

One word per concept, the same in the schema, the API and the screens. Add a word here before using it in code.

| Word             | Meaning                                                             | Not              |
| ---------------- | ------------------------------------------------------------------- | ---------------- |
| **owner**        | Who runs this app. In the database, the login that owns the schema. | admin            |
| **app login**    | The database login the server serves people with.                   | user             |
| **build**        | The app as it was packaged from one commit at one time.             | version, release |
| **start**        | One time the server started, and the build it was.                  | boot, launch     |
| **screen**       | What a person sees at one address, on the website or the iPhone.    | view, route      |
| **landing page** | The website's first page. The iPhone app has none.                  | home             |
| **home**         | The app's first screen.                                             | landing page     |

Words marked "later" are decided in `docs/decisions/0001-the-game.md` and have no code yet.

## Rules

| Word                | Meaning                                                                                                                             | Not                                 |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| **bot**             | An ordered list of rules. It belongs to one kind of challenge.                                                                      | rule set, script, program, playbook |
| **rule**            | One or more conditions joined by all "and" or all "or", and an action.                                                              | line, statement, if-then            |
| **condition**       | What to check, how to compare it and, for most, a number: "the nearest gold is within 4 steps".                                     | trigger, test, clause               |
| **check**           | The first part of a condition, the thing looked at: `nearestGold`, `myBag`. Players unlock checks in practice.                      | subject, sensor, variable           |
| **comparison**      | The middle part of a condition: `atMost`, `moreThan`, `atLeast`, `lessThan`, `exactly`. The words shown for it depend on the check. | operator                            |
| **number**          | The last part of a condition. The vocabulary says which numbers a check takes.                                                      | value, threshold                    |
| **join**            | The word between a rule's conditions, "and" or "or".                                                                                | logic, mode                         |
| **action**          | What a rule makes the bot do: `goHome`, `chaseRival`.                                                                               | move, command                       |
| **move**            | One turn's step of an action, worked out by the world. An action with no move cannot be done, and the bot reads on.                 | action                              |
| **vocabulary**      | The checks, comparisons, numbers and actions that one kind of challenge offers.                                                     | grammar, dictionary                 |
| **fire**            | A rule fires on a turn when it is the first that fits and can be done, so the bot follows it.                                       | trigger, run, match                 |
| **no rule**         | A turn on which no rule fits or can be done, so the bot stands still.                                                               | idle turn, miss                     |
| **bot code**        | A bot as a short text a player can send to a friend.                                                                                | share string, export                |
| **blank**           | A part of a rule that is not chosen yet.                                                                                            | empty, placeholder                  |
| **unfinished rule** | A rule with a blank. It is neither saved nor played. `Draft` in code is a rule on the screen, finished or not.                      | draft (on screens), incomplete      |
| **sheet**           | The panel at the bottom of the screen with the choices for one part of a rule.                                                      | picker, dialog, popup               |

## Playing

| Word                  | Meaning                                                                                        | Not                       |
| --------------------- | ---------------------------------------------------------------------------------------------- | ------------------------- |
| **kind of challenge** | A world with its own vocabulary: the duel, and later the arena. `kind` in code.                | game mode, type           |
| **duel**              | The kind of challenge where two bots collect items and carry them home.                        | ladder, versus            |
| **arena**             | Later: the kind of challenge where many bots eat to grow on an open field.                     | battle royale             |
| **challenge**         | One kind of challenge with its name and settings. A bot is written for it.                     | level, stage, puzzle      |
| **settings**          | Every number of a challenge that playtesting may change, the rule limit included.              | constants, config         |
| **practice**          | Playing the built-in rivals, at any time, with the checks unlocked so far.                     | training, campaign        |
| **rival**             | The bot on the other side. The built-in rivals are the ones met in practice.                   | enemy, opponent, foe      |
| **unlock**            | To gain checks by beating a built-in rival. It applies to practice only.                       | earn, level up            |
| **match**             | Two bots on one map, from the first turn to the last.                                          | game, round, fight        |
| **turn**              | One step of a match, in which both bots decide and move at once.                               | tick, step, frame         |
| **series**            | The same two bots over several maps.                                                           | set, best of              |
| **seed**              | The number a map or a series is made from. The same seed always gives the same one.            | random key                |
| **replay**            | A record of a match, one frame for each turn, from which it is drawn.                          | recording, log, playback  |
| **frame**             | The field as it stands after a turn. Frame 0 is the start.                                     | snapshot, tick            |
| **marked turn**       | The turn that decided a match, where it holds and then rests.                                  | key moment, turning point |
| **moment**            | A turn where something large happened, shown as a diamond on the timeline.                     | highlight, event          |
| **timeline**          | The whole match as a bar, which can be pressed or dragged to go to a turn. `ScrubBar` in code. | progress bar, slider      |
| **verdict**           | Why a rule did not fire on a turn, or that it did, beside the rule.                            | reason, status            |
| **set of maps**       | The 21 maps a series is played on. It stays until the player asks for new maps.                | pool, batch               |
| **win share**         | The share of matches won, with a tie as half: `winShare`, from 0 to 1.                         | win rate, rating          |
| **beaten**            | A rival is beaten when a series against it has more wins than losses.                          | defeated (on screens)     |
| **saved game**        | Everything the app keeps on the device: the bot, the rivals beaten, the theme.                 | save, profile, state      |
| **theme**             | One of the looks a player can switch between.                                                  | skin                      |
| **friend's bot**      | A bot from a code someone sent, to practice against.                                           | guest, imported bot       |
| **lighting**          | Whether a theme is shown `dark` or `light`.                                                    | mode, color scheme        |

## The duel

| Word                 | Meaning                                                                                                | Not                    |
| -------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------- |
| **field**            | The squares a duel is played on.                                                                       | board, grid, arena     |
| **map**              | One field as laid out for a match: its homes, rocks and first items. Its two halves mirror each other. | level, board           |
| **square**           | One place on the field, numbered from 0 at the top left.                                               | cell, tile             |
| **step**             | A move to a neighboring square, and the unit of distance. Distances go around rocks.                   | tile, block            |
| **side**             | `left` or `right`: which home a bot plays from. A player's own bot is shown on the left.               | team, color            |
| **home** (in a duel) | The square a bot starts on, brings items to, and is safe on.                                           | base, nest             |
| **rock**             | A square nobody can enter.                                                                             | wall, obstacle         |
| **item**             | What bots collect: a **turnip** or **gold**. A theme may draw and name them as something else.         | crop, loot, resource   |
| **bag**              | The items a bot carries. Its **weight** may not go over the bag's capacity.                            | inventory, load, cargo |
| **points**           | What an item is worth once it is home.                                                                 | value                  |
| **bank**             | To bring a bag home and score it.                                                                      | deposit, deliver       |
| **knocked over**     | What happens to the bot carrying more when two collide: its bag **spills** and it is stunned.          | hit, killed, tackled   |
| **stunned**          | Sitting out turns after being knocked over.                                                            | frozen, dead           |
| **shielded**         | For a few turns after that, unable to be knocked over or to knock the rival over.                      | immune, invincible     |
| **regrowth**         | New items appearing during a match, in mirrored pairs.                                                 | respawn, spawn         |

## Checking a challenge

| Word           | Meaning                                                                                                    | Not                 |
| -------------- | ---------------------------------------------------------------------------------------------------------- | ------------------- |
| **search**     | A program that tries many bots in a challenge to find the strongest, and a spread.                         | solver, trainer, AI |
| **budget**     | How much work a search may do.                                                                             | effort, limits      |
| **pool**       | Bots given to a search to measure against, such as the built-in rivals.                                    | seeds, baseline     |
| **island**     | One separate line of a search, whose bots never mix with another's.                                        | run, population     |
| **spread**     | Bots chosen from weak to strong.                                                                           | sample, ladder      |
| **contender**  | A bot that plays in a search's tournament.                                                                 | field, entrant      |
| **tournament** | Every contender plays a series against every other, on the same maps.                                      | league              |
| **standing**   | A bot's place in a tournament, with its win shares.                                                        | rank row, score     |
| **gate**       | The check that rejects a challenge that one bot dominates, or that a bot of at most two rules nearly wins. | filter, validator   |

## Competing (later)

| Word                 | Meaning                                                                                         | Not                         |
| -------------------- | ----------------------------------------------------------------------------------------------- | --------------------------- |
| **week**             | The time one weekly challenge is open, from its opening to its close.                           | season, event               |
| **weekly challenge** | The challenge everyone plays in a week, with the whole vocabulary.                              | tournament, contest         |
| **entry**            | A bot submitted to a week. Only a player's latest entry counts.                                 | submission, player, entrant |
| **board**            | A week's ranking of entries: **hand-written** or **AI-assisted**, and later **fully prompted**. | league, leaderboard, ladder |
| **final tournament** | The matches at a week's close, on maps nobody has seen, that set its boards.                    | playoffs                    |
| **coach**            | The AI feature that reads a replay and explains a loss. It never writes the fix.                | assistant, tutor            |
| **AI credit**        | What an AI use costs once the week's free uses are gone. One is one US cent.                    | coin, token, gem            |
