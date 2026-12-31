# First match

A game where a person writes a short list of if-then rules for a bot and never steers it, for the website and the iPhone. First match is a working title, and what the owner decided about the game is in `docs/decisions/0001-the-game.md`: read it before building anything. The repository is public: nothing secret or personal goes in a file, a commit message, a branch name or an issue.

How the repository is built is in `docs/decisions/0002-architecture.md`. Read it before designing anything. A new decision gets its own numbered file beside it. Read `GOTCHAS.md` before acting: it lists traps already hit.

**What is built today:** the server (settings, the PostgreSQL layer, a health route and a readiness route), the duel engine in `shared/`, a landing page, practice against the built-in rivals, the checks and the deploy scripts. Practice runs on the device and asks the server nothing. There are no accounts.

**What comes from the app standard, not from here:** accounts, sign-in, sessions, households and mail. They are being built in `kindyj/app-standards` (issue 10). Do not write another version of one: copy it in when a version of the standard has it.

**One rule of the standard is not met yet:** a browser test must fail on any violation of the content policy, and there is none. It is being built there too (issue 37). Until it is copied in, open a changed screen in a browser and read its console: the tests here compare the policy's text and cannot see what a browser refuses.

## The standard

- **A file listed in `standard.json` is never edited here.** `npm run lint` fails when one differs. To change one, file an issue on `kindyj/app-standards`.
- An app that cannot follow a rule of the standard has a written exception, decided by the owner before the code is written.

## Stack

- One npm workspace repo, TypeScript `strict`, Node 26, which runs the TypeScript of `server/` and `shared/` itself.
- `server/`: Express 5 on PostgreSQL. It serves the API and the website.
- `shared/`: zod schemas and the types inferred from them. The server and the client import from here; neither declares an API shape of its own.
- `client/`: Expo with Expo Router. Its web export is the website, one page of HTML for each screen, and the same code is the iPhone app. Before using an Expo API, read the docs for the SDK in `client/package.json`.

## Conventions

- **Organised by feature.** A feature folder owns its routes, queries, screens and tests. No `controllers/`, `services/`, `models/` or `utils/` folders. One feature uses another only through its `index.ts`.
- **Files stay short:** aim for 200 lines, never past 400.
- **All I/O sits behind an interface** in `server/src/ports/`: the database, the clock, and each outside service. Business logic takes these as arguments and never calls `fetch`, `Date.now()` or the database's driver directly.
- **The client calls the server through `client/src/api/`** and nowhere else.
- **Plain SQL, no ORM.** Every value is a parameter (`$1`), every row read back is parsed with zod, and every query has a test against a real database.
- **A route reads a body with `parseBody(schema, request.body)`,** and a path or a query with `parseAddress`.
- **The schema changes only by adding to the end of `MIGRATIONS`** in `server/src/migrations.ts`. A migration that has reached the live site is never edited.
- **Writes that belong together share one `database.transaction`.** It waits for nothing but the database.
- **Times are integer milliseconds named `*_at_ms`,** in `BIGINT` columns. A number carries its unit in its name, and a boolean is an unnegated predicate: `is_open`, `has_ended`.
- **One word per concept,** the same in the schema, the API and the screens. The words are in `GLOSSARY.md`.
- **The landing page is for the website only.** Only `client/src/first-screen.web.ts` imports it, which an import rule checks; the iPhone app opens on its home.
- **Dark by default, whatever the device says.** Colours come from `useLook()` in `client/src/theme/`, which gives the chosen theme. Light is a choice in settings.
- **What the app keeps on the device goes through `client/src/saved/`,** which reads it with a schema. Nothing else touches `localStorage` or a file.
- **Art is shapes in `client/src/art/`,** drawn with plain views. After changing the Arcade fox, run `node tooling/make-icon.js`.
- **The content policy allows no style or script but this site's own.** Each page is served with the hashes of what is written into it. Never add `unsafe-inline`.
- **Tests come before the implementation,** and a change is one feature slice.

## Prohibited

- `any`, `@ts-ignore`, `eslint-disable`, or a skipped or weakened test.
- Placeholder names outside a short local scope: `data`, `info`, `temp`, `result`, `utils`, `manager`, `process`, `handle`.
- A function named like a read (`get*`, `find*`, `calc*`) that writes or sends.
- Analytics, trackers or any third-party SDK that sees what a person saves.
- Real names, addresses or anything a person saved in tests, seeds, screenshots or prompts. Synthetic data only.
- A new dependency without the owner's approval.
- A `TODO`, `FIXME` or "for now" comment. File an issue instead.
- A GitHub Action or container image referenced by a tag alone. Pin the full commit SHA or digest.
- A promise in the terms or the privacy policy that no law or platform rule requires.

## Commands

Run from the repository root.

- `npm test` runs the tests in `tooling/`, then every workspace's tests, on a database inside the process.
- `npm run test:race` runs the tests of several clients at once. It needs `TEST_DATABASE_URL` to name a real PostgreSQL, as CI does.
- `npm run typecheck` runs `tsc --noEmit` in every workspace.
- `npm run lint` runs the standard's drift check, eslint, the formatter check and the import-boundary check.
- `npm run format` rewrites files the way the formatter check wants them.
- `npm run build:web` writes the website to `client/dist`. The server reads its pages as it starts.
- `npm start` runs the server on port 3000, with its database in `data/postgres`.

Tests, types, lint and the web build must be clean before a change is done.

## Risks stay in a private register, out of this repository

Everything attached to this repository is public: issues, pull requests, review comments, commit messages, branch names, docs, code comments and test names.

- **The test for what is sensitive:** could a stranger use the description to abuse the site, cost the owner money or reach someone else's data? If yes, it stays private. When unsure, treat it so.
- **Such a risk is a row in `risk-register.md`** in the private repository `kindyj/firstmatch-private`, checked out at `../firstmatch-private`. Its public issue, if there is one, has a neutral title and says only what to build.
- **A reviewer returns security findings to the session that launched it,** never in a public comment.

## Hosting and deploys

`docs/hosting.md` says what is in place. Creating or changing anything in Azure, DNS, Expo or another outside service needs the owner's say-so in that conversation. Once the site is live, the app's manager deploys any merged change with `scripts/deploy.sh` when its conditions pass, and nothing in CI deploys.
