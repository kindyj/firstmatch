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

`client/eas.json` builds it with Expo's service. The first build needs `eas init` in `client/`, which writes the project's id into `client/app.json`. The bundle identifier `com.firstmatch.app` cannot be changed once a build has reached App Store Connect. The icon in `client/assets/images/` is a placeholder.

## Looking at the live app

`server_starts` in the database has a row for each start of the server, with its build and time.

## In place

Nothing yet.
