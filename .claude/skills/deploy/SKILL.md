---
name: deploy
description: Deploy esys frontend (Nuxt) and/or admin (Laravel) to production server. Use when user asks to deploy, ship, release, or push to production.
---

# Deploy

Production server: `DEPLOY_SERVER` in the gitignored `.deploy.env` (SSH key auth already configured). Never write the address into tracked files: the repo is public and the origin IP sits behind Cloudflare.

| Target | Server path | Method |
|---|---|---|
| frontend (this repo) | `/var/www/esys.pro` | git pull → npm ci → nuxt build → copy `.output` to `releases/<ts>-<sha>` → switch `current` symlink → `pm2 reload` (zero downtime) |
| admin (`../admin.esys`) | `/var/www/admin.esys.pro` | git pull → composer install → vite build → artisan migrate + optimize |

## How to deploy

All logic lives in `./deploy.sh` (tracked, repo root; server address from `.deploy.env`). Run ONE command — do not SSH manually or replicate its steps:

```bash
./deploy.sh frontend   # frontend only
./deploy.sh admin      # admin only
./deploy.sh all        # both
./deploy.sh rollback-frontend   # point current at the previous release + pm2 reload, no rebuild
```

## Rules

- **Frontend release layout.** pm2 runs `/var/www/esys.pro/current/.output/server/index.mjs` (cwd `current`) from `ecosystem.config.cjs`, which deploy.sh rewrites each run. The build in the repo's `.output` never touches the live workers; each release gets its own empty `.output/cache` (cwd-relative fs storage), so stale i18n/swr entries cannot cross releases. 5 newest releases are kept. Keep this in any recreated script.
- **Run the frontend deploy in the background** (`run_in_background`): build + copy takes ~10 min, over the foreground tool timeout — a killed foreground run drops the ssh log mid-way even though the server finishes.

- **Push first.** Server deploys via `git pull --ff-only` — unpushed commits will not deploy. Check `git status` / push before running.
- Admin repo (`../admin.esys`) pushes to Bitbucket; frontend to GitHub. Push whichever target(s) you're deploying.
- Script is quiet by design (token economy): success prints `✓ ... deployed`; on failure it prints last 30 log lines. Full log path printed at end — read it only if debugging.
- Do NOT run build steps locally as part of deploy; the server builds.
- `frontend` target runs `npm test` + `npm run smoke` (live esys.pro: real `mailto:` links, no Cloudflare `/cdn-cgi/l/email-protection` / `data-cfemail`) before deploying, and `npm run smoke` again after. `SKIP_SMOKE=1 ./deploy.sh frontend` skips only the pre-check — use it when the deploy itself fixes a failing prod. Keep both checks in any recreated script.
- Fresh clone: create `.deploy.env` with `DEPLOY_SERVER=user@host` (ask the user for the address).
- `admin` target also runs `sudo -u www-data php artisan queue:restart` so the demo-platform queue worker (systemd unit `admin-esys-queue`, not pm2 — www-data has no nvm) picks up new code — keep that in any recreated script.
- `admin` target runs `chmod -R ug=rwX storage`, which leaves the dev-runner SSH key `0660`; ssh refuses it. The script re-tightens `storage/app/dev-runner` with `find -type d → 700`, `find -type f → 600` — keep that in any recreated script. Never `chmod 600 <dir>` there: a directory without the `x` bit breaks `mkdir` in `DevRepos::issueDeployKey` (agent run dies with `mkdir(): Permission denied`).

## Demo deploy platform (one-time server setup)

The Vercel-like demo platform (`<slug>-demo.esys.pro`, lives in admin) needs one-time server setup before first use. Runbook: `../admin.esys/docs/demo-deploy-server-setup.md` — follow its "Release order" table (merge branch → push → server steps 0–6 → `.env` → `./deploy.sh admin` → queue worker/grant/webhook/firewall → smoke test). Server steps need root SSH and secrets (Cloudflare token, Origin CA key) — confirm with the user before running them; never paste secrets into chat or commits.
