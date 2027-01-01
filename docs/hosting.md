# Hosting

**Nothing is created yet.** This page is the set-up that `scripts/deploy.sh` and `azure/origin-access.json` are written for. When a part is made and checked, say so under [In place](#in-place) with its date.

**Every change to Azure, DNS or Expo needs the owner's approval in that conversation.**

## Planned

- **The web app** `firstmatch`, in a resource group of the same name, on the Linux plan the owner's apps share, running Node 26. It has a managed identity, no startup command, and HTTPS only.
- **https://firstmatch.example** reaches it through Cloudflare's proxy.
- **Only Cloudflare can reach the app at its own address,** `firstmatch.azurewebsites.net`: `azure/origin-access.json` allows Cloudflare's published ranges and denies everything else. Compare the file with cloudflare.com/ips before applying it. After any change to the app's networking, that address must answer 403.
- **The database** `firstmatch` is on the PostgreSQL server the owner's apps share. It has two logins, `firstmatch_owner` and `firstmatch_app`, both labelled with the web app's managed identity, so no password is kept anywhere. Every other login is refused.
- **`contact@firstmatch.example`** receives mail. The landing page names it.

| Record | Name              | Points to                                                    | Proxied |
| ------ | ----------------- | ------------------------------------------------------------ | ------- |
| TXT    | `asuid`           | the web app's domain verification id, which proves ownership | no      |
| CNAME  | the domain itself | the web app's own address                                    | yes     |
| CNAME  | `www`             | the domain, with a redirect rule that answers with a 301     | yes     |

Never give Cloudflare a rule that caches `/api`.

### Settings

They live in the web app's settings, not in the repository. `server/src/settings.ts` defines what the server reads. `scripts/deploy.sh` refuses to run while one of these is wrong:

| Setting                          | Value                        | Why                                                             |
| -------------------------------- | ---------------------------- | --------------------------------------------------------------- |
| `HOST`                           | `0.0.0.0`                    | The default accepts connections only from inside the container. |
| `PUBLIC_URL`                     | the site's https address     | Where people open the site. It turns HSTS on.                   |
| `DATABASE_HOST`                  | the PostgreSQL server's name | The server does not start without its database.                 |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `false`                      | The zip is already built.                                       |

Azure sets `PORT`, `IDENTITY_ENDPOINT` and `IDENTITY_HEADER` itself. List setting names only, never values.

### Order

1. The web app, with its managed identity, locked to Cloudflare with `azure/origin-access.json`.
2. The database and its two logins.
3. The settings above, the DNS records, and the domain attached to the web app.
4. The first deploy.

## Deploying

```
bash scripts/deploy.sh --dry-run    everything except the upload
bash scripts/deploy.sh
```

It takes the tip of `main` from GitHub, never the files of the checkout it is run from. It refuses when the shared plan is short of memory or a setting is wrong, runs every check, packages the server and starts it from the zip on a PostgreSQL of its own, uploads, and then waits until the site names the new build and `/api/ready` answers 200.

The zip holds the compiled server, `shared` as a package, the packages the server runs on, the website and a file named `build-id`. It is built here because the shared plan has stalled on its own build service.

The server migrates the database as it starts. A deploy with a migration waits for no backup: the PostgreSQL server can be restored to any minute.

## The iPhone app

`client/eas.json` builds it with Expo's service. The bundle identifier `com.firstmatch.app` cannot be changed now that a build has reached App Store Connect.

**A release to TestFlight is meant to need no prompt and no Apple sign-in.** No release has yet been made this way: build 4 was built with no prompts and submitted by the owner. From `client/`, on Node 26:

```
npx eas-cli@latest build --platform ios --profile production --auto-submit --non-interactive
```

It builds the branch that is checked out, so check out `main` and pull first, then uploads the build to TestFlight. `requireCommit` in `client/eas.json` makes it refuse a folder with uncommitted changes, which it would otherwise upload as they stand. Each build counts against the Expo plan's monthly builds, so release when there is something to play, not on every merge. `npx eas-cli@latest build:view <id> --json` and `submit:list -p ios --json` report how each ended; `submit:status --platform ios --profile production --json` reads Apple's side.

What makes that work, set up once on 2026-12-31:

- **The project's id** in `client/app.json`, written by `eas init`.
- **The signing credentials**, kept by Expo. The owner made them with `eas-cli credentials --platform ios`, which signs in to Apple. A provisioning profile lasts 12 months; Expo's documentation says a team App Store Connect key can renew it.
- **The app's record in App Store Connect and an App Store Connect key**, both made by the owner's first `eas-cli submit`, which signs in to Apple. Expo keeps the key; no file here holds it.
- **`ascAppId` in `client/eas.json`**, the app's own number in the store. A submit with no prompts stops without it ("Set ascAppId in the submit profile"). It is not a credential: it will be in the app's public App Store address once the app is released.

A new app needs the two owner's steps again, because each makes something at Apple under the owner's sign-in. Expo's pages on this: <https://docs.expo.dev/build/building-on-ci/> and <https://docs.expo.dev/submit/ios/>.

## Looking at the live app

`server_starts` in the database has a row for each start of the server, with its build and time.

## In place

Nothing yet.
