# AGENTS.md

Agent-facing context for `cyall-web`: the small Node.js app behind cyall.dev. It redirects every link to the same path on contextyall.dev. See `README.md` for its behaviour and the deploy setup.

## Layout

- `server.js`: the entry point. Listens on `PORT`.
- `src/app.js`: the redirect, and all the app's logic.
- `test/app.test.js`: tests over real HTTP requests, with Node's own test runner.
- `.github/workflows/`: `ci.yml` (tests), `release-finalize.yml` (tags and releases a merged release PR) and `deploy.yml` (uploads a release tag to GoDaddy Node.js Hosting).

## Commands

- `npm test` runs everything. There is nothing to install or compile.
- `npm start` runs the app on `PORT`, or 3000.

## Rules

- **This repo is public.** No keys, app IDs, account details or notes about anyone's hosting setup, in code, docs, commits, PRs or issues.
- **Redirect, never proxy.** API keys and entries must not pass through this app. Don't read, forward or log request headers.
- **Redirects only ever go to contextyall.dev.** Any change to how the address is built keeps the "no request target can redirect to another host" test passing.
- **Pages belong in the ContextY'all app**, including the one that explains how to read an entry. This app only sends people there.
- **Keep it free of dependencies** unless there's a real need. The platform installs without `devDependencies`, so anything used at runtime goes in `dependencies`.
- **Pin third-party actions by full commit SHA** with the version in a comment, and never write `${{ ... }}` inside a `run:` block. Pass values in through `env:`.
- Never rebase or force-push. Update a branch from `main` with `git merge --no-ff origin/main`.

## Pull requests

- **Run every PR into `main` through the review loop** (`.claude/skills/review-loop/SKILL.md`), including PRs you open yourself. Don't wait to be asked.
- **Merge when it passes**, without asking. Stop and ask Drew instead for anything the skill lists under "Stop and ask Drew", for a PR from anyone else, or if GitHub refuses the merge.

## Releasing and deploys

- Use the `release` skill (`.claude/skills/release/SKILL.md`). It opens a `release/x.y.z` PR that only bumps the version. Squash-merging it tags, releases and, when `GODADDY_AUTO_DEPLOY` is `true`, deploys to live. Release PRs skip the review loop. Don't merge one unless Drew means to ship it.
- Merging any other PR never deploys. Don't run Deploy unless Drew asks.
- Git sync must stay off in the hosting panel, because the platform refuses uploads while it's on.
