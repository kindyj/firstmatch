# 0004: Practice

Practice was built on 2026-12-31 and its screens were redesigned on 2027-01-01. **The owner decided only what the next part lists. Everything after it is the builder's choice, which the owner can change.** What he decided about the game itself is in `0001-the-game.md`.

## What the owner decided

- **A match plays by itself, and nobody has to ask for it** (2026-12-31): "instead of prompting the user to play a match, i would just play one, like our prototype did".
- **Option A of both redesigns** (2027-01-01), "lets go with A":
  - One screen for each rival: the field on top and the whole ordered list of rules under it. Every rule above the one that fired says why it was skipped. There is no Play button, no results screen and no separate replay. The series is one line at the top.
  - The sentence is the editor: pressing a rule turns its words into buttons, and pressing a word opens a sheet of choices for that part. The field stays in sight.

## Playing

- **A rival is beaten when a series has more wins than losses.** A tie of the two counts is not a win.
- **Beating a rival opens the next one.** A rival once beaten can be played again, and unlocks nothing more.
- **The same 21 maps are played until the player presses "New maps",** so that "Was 8." compares like with like. The set is the same against every rival, and every device gets the same sets in the same order.
- **A series runs when a rival is opened, when a rule is closed after a change, on "Undo" and on "New maps".** None runs while a rule is open, so a choice that is only passed over cannot beat a rival.
- **The first match shown is the worst loss,** or without a loss the closest match. After a change of rules the same match plays again.
- **A bot without rules stands still and is played.** The screen says why it does nothing.
- **A new player starts with one rule, "Always go to the nearest turnip".** It never goes home and so loses, and the match shows why.
- **A built-in rival's rules are not shown.** The screens show its name and what beating it unlocks.
- **A friend's code can be played against or taken as the player's own bot.** Playing against it is open to everyone. Taking it needs every check in it to be unlocked. Beating it unlocks nothing.

## The match

- **The marked turn is the first of these that holds.** For a loss: the knock-over that spilled the most points, if twice those points is at least the final gap; the last turn, if the points still in the bag are at least the gap; the start of the longest run of 10 or more turns with no usable rule; the turn the rival went ahead for good. A win and a tie have versions of their own, in `client/src/replay/marked-turn.ts`.
- **A match takes about 30 seconds at the normal speed,** slows before the marked turn, holds there for 2 seconds, plays to its end and then rests on the marked turn. The speeds are half, normal, double and four times.
- **It stops while a rule is open and when the app is left.** When the device asks for reduced motion it starts at rest on the marked turn.
- **The sentence, the timeline and the controls are hidden while a rule is open.** The field keeps its place and size, and the rule gets the room.
- **Under the field is the sentence on the turn, never cut.** It takes two lines, or as many as the longest sentence of the match needs, so nothing moves from turn to turn.
- **A rival beaten earlier is still beaten when a later series is lost.** The header then says "Beat Plodder before".
- **"New maps" asks for the set after the one in front.** Pressing it again before the first turn of the new maps has played changes nothing. With reduced motion no turn plays, so there a second press moves on another set.
- **On the iPhone only the swipe from the edge goes back on this screen.** The swipe across the whole screen, which iOS 26 added, would take a drag along the timeline.
- **The list scrolls to the rule that fired** until the player scrolls it.
- **Below 560 points of height, counted at the normal text size, the whole screen scrolls** and the field does not stay in sight.
- **Every match, the matches lost by rule and the turns each rule fired are under the rules.**
- **An old address leads on:** `/rules` to the next rival, `/replay` to the rival it names. The one match a `/replay` address named is not opened.

## Editing rules

- **Every change to a finished rule is saved at once.** "Undo" takes changes back until the player leaves the screen.
- **A new rule starts blank, above a last rule that always fits.** While it has a blank it is neither saved nor played, and it says so. Leaving the screen drops it.
- **Up, down, "Delete" and "Done" stand right under the field while a rule is open,** where the sentence comes back once it is closed. The second press of a double one then lands on words and not on another rule. On a low screen, where everything scrolls, they stand in the rule.
- **"Add a rule" opens the rule that is still empty, if there is one,** and adds none.
- **Choosing a check, an action or a join closes the sheet.** The sheet for a comparison and a number stays until "Done", since both are often changed.
- **Numbers that mean nothing are not offered,** such as "holds at least 0". A saved bot or a code that has one still loads and plays.
- **Rules are moved with a drag bar or with arrows,** which show while a rule is open.
- **Rule text in the list is 12 points.**
- **The list of checks names each check alone, with no comparison or number,** because choosing one keeps the comparison and number already set. Sentences call two checks "my bag", so the list calls the one that compares the two bags "my bag by weight".

## The first visit

- **A new player's screen says that food scores only once it is carried home and that the bot has no rule that takes it home.** A blank rule stands first, and a line says which thing to press. It does not say what to choose.
- **It shows while no rival is beaten and the bot is the one the game starts with,** so nothing more is stored. It ends for good on that visit once the first rule is closed, the blank rule is deleted or "Skip" is pressed. "Skip" takes the blank rule away and leaves "Undo" as it was. If nothing was changed it shows again when the screen is opened again.

## Looks

- **All art is rectangles, ovals and triangles drawn with plain views,** listed as numbers in `client/src/art/`. No drawing package is approved.
- **The fonts are those the device already has:** monospaced for Arcade, rounded for Night harvest, narrow for Workbench. On the website the font depends on the visitor's device.
- **Each theme has a dark and a light set of colors. The field stays the same in both.**
- **The words stay "turnip" and "gold" in every theme,** because the sentences come from the shared vocabulary. A legend under the rules says what each theme draws for them.
- **The app icon is the Arcade fox,** drawn by `node tooling/make-icon.js` from the same shapes as the game.

## Kept on the device

- **One text holds everything:** the bot, the rivals beaten, the theme, a friend's bot and which set of maps practice is on. A part that cannot be read falls back alone, so a bot made illegal by an update costs no progress.
- **When the device refuses to save, the app still plays and says so on every screen.**
- **Text that cannot be read whole is copied aside before anything is written over it.** The app has no way to open the copy, and only the latest is kept. If the text can be neither read nor copied, nothing is written until the app is opened again.
- **On the iPhone a save goes to a second file, which then replaces the first.** The package deletes the old file and then moves the new one, so for a moment only the second exists, and the app reads that one if it was closed then. This was tested with a stand-in for the device's files, not on an iPhone.

## What was measured

On 2027-01-01, on the developer's computer: from pressing "New maps" to the new result took 33 to 54 ms in Microsoft Edge, drawing included. The series alone took about 14 ms in Node. In Node with its optimizing compilers off, which is closer to how an iPhone's engine runs, it took 86 to 132 ms. It was not measured on an iPhone.
