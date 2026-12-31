# 0001: The game

Decided by the owner in a grilling session on 2026-12-31 (56 questions). First match is a working
title. Where a line is in quotation marks it is the owner's own words; the rest is what he agreed
to. Numbers marked "a setting" are starting values, to be changed by playtesting: "everything
needs to be playtested".

The idea began in a chat on 2026-12-30, which produced two single-page prototypes. Both are
discarded: "we can disgard the prototype built in chat, we're going to build an mvp after this
grilling session". They are named here only where a decision refers to what they showed.

## What the game is

- **The player writes rules and never steers.** "A game in which you set rules and conditions
  instead of doing things." A bot reads its rule list from the top and follows the first rule
  that fits and can be done. The loop is: write rules, watch the match, see which rule fired,
  change one rule.
- **The player is someone who has never written code, on a phone first.** "It's also primarily a
  mobile game."
- **A rule has one grammar everywhere:** what to check, how to compare, a number, then an action.
  A rule holds a small number of conditions joined by all "and" or all "or".
- **Each kind of challenge brings its own conditions and actions** to that grammar, and a bot
  belongs to one kind of challenge. A player learns the editor once.
- **The rule budget is the same for every player in a challenge, and is never sold or earned.**
  How many rules, the size of the field and the length of a match are settings of each challenge:
  "6 may be too low", and all three are "up in the air for long term".

## Kinds of challenge

- **The duel:** two bots on a grid collect items and carry them home.
- **The arena:** many bots on an open field eat to grow, and a bigger bot swallows a smaller one.
  "The arena is just a different kind of challenge."
- **One pipeline, a simulation for each kind.** The rule interpreter, the editor, the replay
  format and the ranking are shared. Each kind of challenge has its own world code, and the arena
  keeps continuous movement.
- **Nothing is steered in the arena.** In the prototype the owner played one playbook and took
  the wheel only to free a bot stuck on a bramble, so playbook swapping, hand steering and the
  dash button are cut. Dashing stays as an action a rule can choose.
- **No third kind** until these two are balanced.

## Competition

- **Asynchronous only.** A player submits a bot, and it plays other submitted bots. Nobody has to
  be online, and there is no real-time play between people. Arena matches run unattended in the
  same way.
- **Practice at any time** against built-in rivals. New players start with a few conditions and
  unlock the rest by beating rivals. This applies to practice only.
- **A weekly challenge,** open once a player has beaten the first three rivals, with the whole
  vocabulary available. Each week has one kind of challenge and its own settings.
- **The server alone runs every match that counts.** The phone runs matches for practice and
  plays back what the server recorded.
- **Ranking a week:** unlimited resubmissions, and only the latest entry counts. During the week
  a provisional rank comes from matches against a sample of current entries. At the close a final
  tournament on maps nobody has seen sets the board.
- **A duel has a winner. An arena entry is seated with others drawn at random over many rounds
  and scored by its average finishing place.**
- **Rules are hidden while a week is open and shown when it closes.** During the week a player
  can watch replays against other entries without seeing their rules.
- **At the close a player gets** their final place, the replays of their best win and worst loss
  from the final tournament, every bot's rules, and the next week already open.
- **Bot codes stay, for practice.** A player can copy their bot as a code and a friend can paste
  it in as a rival.
- **Names on a board are picked from a generated list.** No free text is shown to other people.
  "We can start with that and add moderation later."

## Leagues

- **Two boards each week: hand-written and AI-assisted.** "As soon as you ask for AI help, you
  move from the non AI league to the AI league with no more chances on the non AI league for the
  week."
- **Everyone starts each week on the hand-written board.** Any AI use that week, free or paid, in
  practice or in the challenge, moves the player to the AI-assisted board for the rest of that
  week.
- **The entry a player had before the move stays on the hand-written board, frozen.** The app
  warns before the first AI use of a week, so the player can resubmit the entry they want kept.
- **The coach explains and never writes the fix, on both boards.**
- **A third board comes after launch: fully prompted.** "You don't write the rules directly, you
  prompt the AI and see how well you prompted it." Its own decisions (one model for everyone, a
  limit on the prompt, whether the compiled rules are shown) are not made yet.

## The boards before there are players

- **Each board starts with 133 bots built by AI** (a setting). "They are replaced as players join
  and are regularly active. So at the end of week 1, if we have 10 active players, we go down to
  123 bots."
- **Active means the player submitted that week.** The bot removed is the one nearest that player
  in rank, so the spread of strengths holds.
- **They are made in a few model calls, not one each.** Each call returns many rule sets, the
  game's own validator discards any illegal one, a tournament among them measures their strength,
  and the ones kept cover weak through strong. A search program fills any gap in the spread.
- **No bot is marked on a board.** The app never calls the entrants players and never shows a
  count of players, and its how-it-works text says that boards include computer-made bots.

## Making a week

- **A scheduled job builds each week unattended** and keeps four approved weeks queued: it picks
  the kind of challenge and its settings, runs the gate, and makes the board's bots.
- **The gate:** a search runs for a fixed budget, and the challenge is rejected if one rule set
  beats nearly everything or if a two-rule bot finishes near the top. The owner plays each new
  kind of challenge himself; the gate cannot tell whether one is fun.

## AI

- **AI is around a match and never inside one.** Matches run on the rule engine alone.
- **Three features:** turning a description in plain English into rules, a coach that reads a
  replay and explains a loss, and a rival built to beat the player's own bot.
- **Every answer is checked against the game's list of conditions and actions,** and one that
  does not fit is refused.
- **Three free uses a week** (a setting), on any feature, reset when the week opens, with no
  carry-over. A daily allowance was refused as "too generous".
- **One flat price in AI credits for any use,** set after the real cost of each feature is
  measured. The measured costs and the number are put to the owner before code uses them.
- **AI credits are sold in the iPhone app first, as in Snap and Log** (kindyj/snapandlog issue
  161): an Apple consumable verified on the server, one AI credit for one US cent, and nothing
  sold on the website. "When Top Up Jar goes live, we move there. This should be the standard
  across apps."

## Who can play, and identity

- **The game is made and described for people aged 13 and over.** When the device's age signal
  or the app's age question says under 13, that person gets practice only: no board, no AI and
  no purchases.
- **Nobody signs up.** An identity is made silently on the device, and it holds the player's
  bots, board entries and AI credits. Linking it to Apple, Google or an email address is offered
  for moving to a new phone or to the website, and is never required.
- **The iPhone app launches in the United States only.**
- **No notifications in the first version.**

## Look

- **Three themes, and the player can switch between them:** a night turnip field with harvester
  robots, tin toys on a workbench, and bright line art on black. The owner accepts the cost of
  drawing everything three times. Themes are built in from the first step.
- **The line-art theme is the default and the face on the store.**
- **Watching a match:** a replay plays in about 30 seconds (a setting, and a challenge may ask
  for longer), with pause, a scrub bar and a speed button, and the firing rule highlighted. After
  a submission the app offers the worst loss first.

## The build

- **Inside the app standard,** rebuilt from the starter, with each simulation as pure TypeScript
  in `shared`.
- **Order, each step shippable:**
  1. Practice: the duel against built-in rivals, on the website and the iPhone.
  2. The weekly challenge with the hand-written board.
  3. AI features, the weekly free uses and the AI-assisted board.
  4. AI credits sold in the iPhone app.
  5. The arena.
  6. The fully prompted board.
- **The first version is steps 1 to 3.**

## What follows from it, and is not a decision

- **The repository is `firstmatch` for now,** as the standard names a repository after its
  product. The shipping name needs a trademark and domain check before it is put to the owner.
- **The game needs written exceptions to the standard** before code is written: no required
  accounts, and no households. Both are asked of the owner on kindyj/app-standards.
- **How a consumable is credited again after a reinstall** is read in Apple's current purchase
  documents before step 4 relies on the device identity.

## Not decided

- When a week opens and closes, and in which time zone.
- The model and provider behind each AI feature, which are chosen by measuring.
- The pack of AI credits on sale and its price.
- Every setting named above.
