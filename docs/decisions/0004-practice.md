# 0004: Practice

**These are the builder's choices, made while building practice on 2026-12-31. The owner has not decided any of them.** Each can be changed. What the owner did decide is in `0001-the-game.md`.

## Playing

- **A rival is beaten when a series has more wins than losses.** A tie of the two counts is not a win.
- **Beating a rival opens the next one.** A rival once beaten can be played again, and unlocks nothing more.
- **Each series has new maps, and every device gets the same ones in the same order.** The seed comes from how many series the player has played, so no clock or chance is needed and a series can be reproduced.
- **A new player starts with one rule, "Always go to the nearest turnip".** It never goes home and so loses, and the replay shows why.
- **A built-in rival's rules are not shown.** The screens show its name and what beating it unlocks.
- **A friend's code can be played against or taken as the player's own bot.** Playing against it is open to everyone. Taking it needs every check in it to be unlocked. Beating it unlocks nothing.

## Editing rules

- **Every change is kept at once.** There is no save button and no undo.
- **A new rule goes above a last rule that always fits,** since the bot would seldom read past that one.
- **Two checks are both called "my bag",** so the list of checks shows each as a whole condition, such as "my bag is lighter than the rival's".

## Replays

- **The speeds are half, normal, double and four times.** Scrubbing or stepping pauses.
- **A replay lasts until the app is closed.** The series is kept in memory and is not written to the device.

## Looks

- **All art is rectangles, ovals and triangles drawn with plain views,** listed as numbers in `client/src/art/`. No drawing package is approved.
- **The fonts are those the device already has:** monospaced for Arcade, rounded for Night harvest, narrow for Workbench. On the website the font depends on the visitor's device.
- **Each theme has a dark and a light set of colors. The field stays the same in both.**
- **The words stay "turnip" and "gold" in every theme,** because the sentences come from the shared vocabulary. A legend under the replay says what each theme draws for them.
- **The app icon is the Arcade fox,** drawn by `node tooling/make-icon.js` from the same shapes as the game.

## Kept on the device

- **One text holds everything:** the bot, the rivals beaten, the theme, a friend's bot and the count of series. A part that cannot be read falls back alone, so a bot made illegal by an update costs no progress.
- **When the device refuses to save, the app still plays and says so on every screen.** What could not be read is never written over.

## What was measured

A series of 21 matches took 40 ms in Chromium on the developer's computer, from the press to the result. With Node's compiler off, as an iPhone's engine runs, the same work took about 140 ms there. It was not measured on an iPhone.
