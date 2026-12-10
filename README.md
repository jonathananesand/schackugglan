<p align="center">
  <img src="docs/design/assets/logo-mark.svg" alt="Schackugglan" width="120" height="120">
</p>

# Schackugglan

A free, open-source chess coach for kids, in Swedish and English. It runs in the browser with no backend, no accounts and no tracking.

Live site: https://jonathananesand.github.io/schackugglan/

## About this project

Schackugglan is a private family project: a Swedish chess coach for my two kids. It is open source because it might be useful to others, not because it is production-grade.

**How it was built.** Nearly all the code, the lesson content and the artwork were written by an AI coding assistant (Claude Code) under my direction. I decided what to build and made the product calls. **I have not reviewed the code line by line.**

**What backs it.** The project has automated unit and end-to-end tests, axe accessibility checks, and a validator that checks every lesson position and answer set. The AI also ran its own code reviews. None of that replaces a human review.

**Privacy.** The app is built to run entirely in the browser. Progress is stored on the device and nothing is sent anywhere.

Issues and pull requests are welcome.

## Development

Requires Node 24 (see `.nvmrc`).

```
nvm use
npm install
npm run dev         # dev server
npm test            # unit tests
npm run lint        # eslint + prettier check
npm run typecheck   # tsc
npm run build       # typecheck + production build
npx playwright install chromium webkit   # once, for the e2e tests
npm run e2e         # builds with the /schackugglan/ base path, tests desktop, tablet and phone sizes
npm run sim:levels  # plays the five computer levels against each other (10-20 min, --games 10 for a quick look)
```

## License

GPL-3.0-or-later. See [`LICENSE`](LICENSE). Stockfish and chessground, which this project uses, are GPL-3.0 as well.
