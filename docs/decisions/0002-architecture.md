# Architecture

This repository was made from the app standard's starter (`kindyj/app-standards`), which gives each choice below its reason and its source. `standard.json` names the version.

## Shape

- One npm workspace repo, TypeScript strict: `client/` (Expo), `server/` (Node 26, Express 5) and `shared/` (zod schemas and the types both sides import).
- Feature folders: each owns its routes, queries, screens and tests.
- All I/O behind interfaces. Business logic never touches it directly.
- The website and the iPhone app are one codebase. Android is not built.

## Database

- PostgreSQL, with plain SQL. One database, and two logins: the owner changes the schema as the server starts, and the app login reads and writes rows.
- The schema is a numbered list of migrations that is only added to. `/api/ready` fails while one is pending.
- On a developer's machine and in local tests the database is PGlite, inside the process. In CI it is PostgreSQL 17.

## Website

- Every screen is rendered to HTML when the website is built (`web.output` is `static`), so a search engine can read the landing page.
- The landing page is `/` on the website and is not in the iPhone app.
- Each page has a content policy that allows the inline scripts and styles written into it, by hash, and no other.

## Checks

- A 400-line cap and banned placeholder names are lint errors, and the lint and import rules are tested themselves.
- CI: tests, types, lint, import boundaries, the drift check, the web build, the packaged server, gitleaks (also before each commit), CodeQL and dependency review. Every action is pinned by SHA.

## Risk register

- A private repository, `kindyj/firstmatch-private`, holds `risk-register.md`. A risk found while building becomes a row there, never a public issue.

## License

AGPL-3.0. Outside contributions are not taken, which keeps the owner the sole copyright holder, as shipping AGPL code to the App Store needs.
