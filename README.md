# First match

A game where you write a short list of if-then rules for a bot and never steer it. The bot reads the list from the top and follows the first rule that fits. You watch the match, see which rule fired, and change one rule. First match is a working title.

What was decided about the game is in [`docs/decisions/0001-the-game.md`](docs/decisions/0001-the-game.md).

## Status

Practice is built: eight rivals, each on one screen where a match plays over the player's rules and the rules are changed in place. It runs on the website and the iPhone from one codebase. The engine of the duel is in `shared/src`: the rules, the matches, the rivals and the search that checks a challenge's balance.

Under it stands a server with a database, a landing page, the checks and the deploy scripts. The weekly challenge is not built.

## Running it

Needs Node 26. The database is inside the server while it runs on your machine, so there is nothing else to install.

```
npm install
npm run hooks
npm run build:web
npm start
```

The website is at http://127.0.0.1:3000. `.env.example` lists every setting.

`npm run hooks` turns on the commit hook that refuses a secret. It needs [gitleaks](https://github.com/gitleaks/gitleaks).

```
npm test
npm run typecheck
npm run lint
```

## Contributing

Outside contributions are not taken. The code is public so that anybody can read it and use it under its license.

## License

[AGPL-3.0](LICENSE).
