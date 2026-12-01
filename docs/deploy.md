# Deploying to GitHub Pages

The site is published at **https://jonathananesand.github.io/schackugglan/** by the workflow in
`.github/workflows/ci.yml`. Every push to `main` runs lint, typecheck, tests and a build, and if
those pass, publishes the build. Pull requests run the checks but are never published.

## One-time setup (about 2 minutes)

1. The repository must be **public** (free GitHub Pages requires it). Done.
2. On GitHub open the repo, then **Settings > Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**. There is nothing else to
   choose or save.
4. Push to `main` (or re-run the workflow from the **Actions** tab). The first deploy takes a minute
   or two.
5. Open the URL above. The `deploy` job in the Actions tab also prints it.

If the `deploy` job fails with "Pages site not found" or a 404 from the API, step 3 was not done
yet. Do it, then use **Re-run failed jobs** on the Actions run.

## Why the URLs look like `#/play`

GitHub Pages can only serve files that exist, so a deep link such as `/schackugglan/play` would
return a 404 page. The app uses hash routes (`/schackugglan/#/play`) instead. They work from any
sub-path, offline, and without redirect tricks.

## The base path

The app is built with `VITE_BASE=/schackugglan/` in CI. Locally the base is `/`. To try the
production build locally the way Pages serves it:

    VITE_BASE=/schackugglan/ npm run build
    VITE_BASE=/schackugglan/ npm run preview
    # open http://localhost:4173/schackugglan/

If the repository is ever renamed, change `VITE_BASE` in the workflow and in `docs/deploy.md`.
