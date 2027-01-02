# Gotchas

Traps already hit in the apps this one is built like. Read before acting; add one as a rule, then the reason.

- **Changing `overrides` in `package.json`: delete `package-lock.json` and every `node_modules`, then `npm install`.** With a lockfile present npm keeps the old version and reports it as `invalid`. Confirm with `npm ls <package>`.
- **The `overrides` on `plist` and `minimatch` replace vulnerable versions that Expo's build tools ask for.** Dependency review blocks a pull request without them. When upgrading Expo, remove them and run `npm audit`; put back only what it still reports.
- **Never name a script `prepare`, `pre…` or `post…` and expect it to run.** `.npmrc` turns install scripts off, and npm then skips every script that would run before or after another. The hook is set with `npm run hooks`.
- **Import a file in `server/` or `shared/` with its `.ts` extension, never `.js`.** Node runs the file as it is, and the client's bundler reads `shared/` from source.
- **Write no `enum`, `namespace` or constructor parameter with `private` in `server/` or `shared/`.** Node only removes types, and these are more than types. The type check refuses them.
- **Run `npm run build:web` before `npm start`, and restart the server after building again.** It reads each page once as it starts, and does not start without them.
- **A screen of the website is a page of HTML, so nothing in it may need a browser while it is built.** Read `window` or storage in an effect. What the first drawing shows must be the same in the build and in the browser.
- **Give a screen its title with `Screen` or `Page` from `client/src/ui/`, not `generateMetadata` alone.** The page keeps the title it was built with when a person goes on to another screen.
- **Read the saved game only inside a `Screen` or a `Page`.** It is not read yet at the first drawing, and `useGame` throws there.
- **Never put a `.web.tsx` file in `client/src/app/` to keep something out of the iPhone app.** Expo Router bundles every file of that folder on every platform and picks one as the app runs. Import a file outside it instead, with a `.web.ts` twin, as `first-screen.ts` does.
- **After an upgrade of Expo or React Native Web, open the site in a browser and read its console.** A style or script the content policy does not allow fails without another sign.
- **Run `npm run lint` after the last edit to any file, Markdown included.** The formatter check covers the docs.
- **A column or property may not be named `data`, `info`, `temp`, `result`, `utils`, `manager`, `process` or `handle` either.** `id-denylist` reports object keys as well as variables.
- **An agent cannot open `.env.example` with its file tools.** The deny rule for `.env.*` in `.claude/settings.json` covers it. The settings are defined in `server/src/settings.ts`.
- **Git hooks are set for the whole clone.** `npm run hooks` in one worktree sets them for all, and a commit then needs `gitleaks` on the PATH.
- **Lint reads names, not values, so some ways around the I/O rules pass it.** Watch in review for a renamed global (`const D = Date; D.now()`), a name built at run time and a package that does the I/O itself. When adding a package that makes network calls, add its name to `NETWORK.modules` in `eslint.config.js`.
- **Call `request.get(name)` on the request; never destructure `get` from it.** Express reads the headers through `this`.
- **An error thrown by a port must not have a `status` property.** `app.ts` takes a 4xx there for the visitor's own mistake: it answers with that status and logs nothing.

## The iPhone's JavaScript engine lacks functions that Node and browsers have

**Before calling a newer built-in function in `client/` or `shared/`, check that the iPhone's engine has it: a passing test, type check and browser do not show that.** The app there runs on Hermes, and calling a function it lacks ends the app. `toSorted` is missing from the Hermes of React Native 0.88.2 (sort a copy, `[...list].sort(compare)`, which lint asks for), while `toSpliced`, `toReversed` and `findLastIndex` are there. Hermes keeps the names of its built-ins as plain text, so search the engine inside a built app: unzip the `.ipa` and run `grep -c toSorted Payload/*.app/Frameworks/hermesvm.framework/hermesvm`, where 0 means it is missing. A match proves less: `findLast` is also found in `findLastIndex`, and a function of arrays may still be missing from typed arrays. Repeat that after an upgrade of Expo. The symptom was an app that closed as a rival was pressed. (2027-01-01.)

## The domain is a placeholder

**Before hosting the website or sending mail: replace `firstmatch.example` everywhere it appears.** No domain is bought and the name is not decided (issue 9), so the app was made with a reserved name that reaches nothing. `grep -rIl firstmatch.example . --exclude-dir=node_modules` lists the files. The iPhone app's bundle identifier, `com.firstmatch.app`, was decided by the owner on 2026-12-31 and does not follow the domain; it is permanent once a build reaches App Store Connect. (2026-12-31.)

## Node 26 on a machine whose default is older

**When the machine's default Node is not 26, run the checks through the version manager, not with plain `npm`.** The default stays older where other projects need it, and plain `npm` then runs these checks on the wrong Node and the wrong npm. With fnm on Windows: `fnm exec --using=26 npm.cmd test` (`npm.cmd`, because fnm cannot start `npm` by that name there). (2026-12-31.)

## Native modules nobody names

**Name `react-native-gesture-handler`, `react-native-reanimated` and `react-native-worklets` in `client/package.json` at the versions in `node_modules/expo/bundledNativeModules.json`, even though no file imports them.** `expo-router` depends on `react-native-drawer-layout`, which needs the first two as peers, and `react-native-reanimated` needs the third, so npm installs all three anyway, at their newest versions, and the iPhone build compiles whatever is installed. `tooling/native-module-versions.test.js` fails when an installed native module is not at the version this Expo release expects. The symptom was an Xcode error in the build on Expo's service: "Define WORKLETS_STABLE_API_TARGET as a SemVer string in your native build settings to use the Worklets C++ API", with `react-native-worklets` 0.15.0 installed where 0.13.3 was expected. (2026-12-31.)
