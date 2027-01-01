# cyall-web

The app behind [cyall.dev](https://cyall.dev), the short-link domain for [ContextY'all](https://contextyall.dev).

A link such as `https://cyall.dev/Wq8ZrN4sYc1HtU6J` names a ContextY'all entry by its public ID. It can sit in an `AGENTS.md` file or a code comment without giving away what the entry is about. This app sends each link to the same path on contextyall.dev and does nothing else.

## What it does

| Request | Response |
| --- | --- |
| `GET` or `HEAD` on any path | `302` to `https://contextyall.dev` with the same path and query. The plain-text body names the address, for clients that don't follow redirects. |
| `GET` or `HEAD /health` | `200 ok`, for the platform's health checks |
| Any other method | `405`. Send API requests to contextyall.dev. |

- **It redirects and never proxies.** API keys and entries don't pass through it, and it doesn't read or log request headers. Don't send an API key to cyall.dev: use contextyall.dev directly.
- **It doesn't check whether an ID exists.** Every ID gets the same answer here.
- **The redirect is temporary (`302`)**, so browsers don't hold on to it if cyall.dev changes later.

It needs Node.js 22 or later. It has no dependencies, no database and no secrets.

## Running it locally

```bash
npm test
npm start    # http://localhost:3000, or set PORT
curl -i http://localhost:3000/Wq8ZrN4sYc1HtU6J
```

The redirect is in `src/app.js`, and `server.js` starts it.

## Releasing

A release is a pull request from `release/x.y.z` into `main` that only bumps the version in `package.json` and `package-lock.json`. Its body holds the release notes between `<!-- release-notes:start -->` and `<!-- release-notes:end -->`. Agents open it with the `release` skill.

Squash-merging it runs `.github/workflows/release-finalize.yml`, which tags the merge commit `x.y.z`, creates the GitHub release `vx.y.z` and, when the `GODADDY_AUTO_DEPLOY` repository variable is `true`, starts Deploy on the new tag.

## Deploying

The app runs on GoDaddy Node.js Hosting. `.github/workflows/deploy.yml` tests a release's tagged commit, uploads it to the app's preview and publishes preview to live, using the reusable workflow from [godaddy-nodejs-cicd-actions](https://github.com/DrewAPicture/godaddy-nodejs-cicd-actions). Merging a normal pull request never deploys.

To deploy by hand, run **Deploy** from the Actions tab and pick a release tag under "Use workflow from":

| Mode | What it does |
| --- | --- |
| `preview` | Uploads to preview and stops. |
| `publish-preview` | Publishes what is already in preview. |
| `preview-and-publish` | Does both. |

- **To roll back**, run Deploy on the older release's tag with `older-release` checked and the mode set to `preview-and-publish`.
- **After a failed deploy**, use "Re-run all jobs". "Re-run failed jobs" skips the check that the release is still the latest one.

### Setup, once

1. In the hosting panel:
   - Create the app by uploading a zip of the source.
   - In the app's General settings, set the root path to `/health`. The platform's health checks can't use `/`, because it redirects to another site.
   - Leave Git sync disconnected. The platform refuses uploads while it's connected.
2. Create a GoDaddy Personal Access Token with `hosting.application:read`, `hosting.source:read`, `hosting.source:write` and `hosting.deployment:execute`.
3. In this repository's settings, create the environment `production`. Under "Deployment branches and tags", choose "Selected branches and tags" and add only the **tag** rule `*.*.*`. Add the token there as the environment secret `GODADDY_PAT`.
4. Add a tag ruleset for `*.*.*` with "Restrict updates" and "Restrict deletions" on. Leave "Restrict creations" off, because the release workflow creates the tags.
5. Add two **repository** variables (Settings, Secrets and variables, Actions, Variables). They can't be environment variables, because the deploy workflow reads them outside the environment:
   - `GODADDY_APP_ID`: the app's ID.
   - `GODADDY_AUTO_DEPLOY`: `true` to deploy each release when its pull request merges.

## License

[MIT](LICENSE)
