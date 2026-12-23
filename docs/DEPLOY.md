# Deploying to Vercel (Hobby)

Steps for the repository owner. Not yet run: labels in Vercel's screens may differ slightly.
Hobby is for non-commercial, personal use.

## Before you start

- The Vercel preparation PR is merged, so `main` sends the security headers and `noindex`.

## Create the project

1. Go to <https://vercel.com/signup>, choose **Hobby**, then **Continue with GitHub** as
   `FabianHaxhiaj22`.
2. On the dashboard: **Add New…** → **Project**.
3. Under **Import Git Repository**, choose your GitHub account. If `tonematch` isn't listed, use
   the link to adjust the GitHub App's permissions, pick **Only select repositories**, select
   `tonematch`, and save.
4. Click **Import** next to `tonematch`.
5. Leave **Framework Preset** (Next.js), **Root Directory** (`./`) and the build settings as they
   are: `vercel.json` sets the install and build commands.
6. Open **Environment Variables** and add `ENABLE_EXPERIMENTAL_COREPACK` with the value `1`.
   Without it Vercel picks an older pnpm from the lockfile, not the `packageManager` version.
7. Click **Deploy**. This first deployment is production, built from `main`.

## Check the build log

- `node -v` prints `v24.15.0` or newer 24.x.
- `pnpm -v` prints `12.18.0`.
- `models:fetch ✓` appears twice (model and WASM; a checksum mismatch fails the build).

If the install fails with `Cannot find matching keyid`, that is Corepack: see Vercel's error page
for it before changing anything in the repo.

## Settings after the first deployment

1. Project → **Settings** → **Build and Deployment** → **Node.js Version**: **24.x** → **Save**.
2. Project → **Settings** → **General** → **Vercel Toolbar**: set **Pre-Production Deployments**
   and **Production Deployments** to **Off** → **Save**. The toolbar loads a script from
   `vercel.live`, which the security policy blocks.
3. Leave **Analytics** and **Speed Insights** off: the app says it has no tracking.
4. Add the GitHub App and the project to `docs/REPO_SETUP.md`.

## Check the live site

- `curl -I https://<your-address>/analyze` shows `content-security-policy`, `x-frame-options`,
  `permissions-policy`, `referrer-policy`, `x-content-type-options`,
  `strict-transport-security` and `x-robots-tag: noindex, nofollow`.
- Open the browser console and run a whole analysis: no red Content Security Policy messages.
- **On a real iPhone (Safari)**, which no automated test has covered: upload a photo, use the
  camera, finish the white-paper step, open the result, save and share the card, switch language.
  Connect the phone to a Mac's Web Inspector, or at least watch for "The analysis couldn't start".
- **In real Firefox** (desktop): the same run, with the console open.
- Test on real phones (SPEC §14 checklist). Preview deployments may ask you to
  sign in to Vercel first.
- Preview deployments for commits by someone other than the project owner may be blocked on Hobby.

## Before search engines may index it

Publish the privacy page first, then set `ALLOW_INDEXING` in `src/lib/security/config.ts`.
