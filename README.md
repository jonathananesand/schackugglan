<p align="center">
  <img src="docs/design/assets/logo-mark.svg" alt="Schackugglan" width="120" height="120">
</p>

# Schackugglan

A free, open-source chess coach for kids, in Swedish and English. It runs in the browser with no backend, no accounts and no tracking.

Live site: https://jonathananesand.github.io/schackugglan/

## What it does

- **Play** a friendly game against Stockfish at five animal levels (Mus, Kanin, Räv, Björn, Lejon), tap or drag, with free takebacks.
- **Ugglan hjälper mig** (optional): the owl can give hints in three steps, from a question to the actual move, and speaks up only for big things.
- **Lessons** in short Swedish exercises, from safe and unsafe pieces to forks, pins, mate in two and passed pawns. Every lesson is open from the start, and the kids earn stars.
- **Stickers** for finished stages, for beating the animals, and a few specials.
- One profile per kid. Progress is kept on the device.

Status: a work in progress. Offline use and install guides are planned but not done yet.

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
npm ci                # or npm install
npm run dev           # dev server on http://localhost:5173/
npx playwright install chromium webkit   # once, for the e2e tests
```

| Command                   | What it does                                                                                         |
| ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm test`                | Unit and component tests (Vitest)                                                                    |
| `npm run e2e`             | Playwright against a production build served from `/schackugglan/` (Chromium and WebKit, plus tablet and phone sizes for the board) |
| `npm run lint`            | ESLint, Prettier check and a lockfile check                                                          |
| `npm run typecheck`       | `tsc --noEmit`                                                                                       |
| `npm run validate:lessons`| Checks every lesson position: legal FEN, accepted moves legal, the goal really reached               |
| `npm run build`           | Typecheck and production build                                                                       |
| `npm run sim:levels`      | Plays the five computer levels against each other (10-20 min, `--games 10` for a quick look)         |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, `validate:lessons`, unit tests and a build, then the e2e tests, and publishes `main` to GitHub Pages. See [`docs/deploy.md`](docs/deploy.md).

## Where things are

- [`SPEC.md`](SPEC.md): what is being built and why. [`tasks/plan.md`](tasks/plan.md) and [`tasks/todo.md`](tasks/todo.md): the plan and the task list with progress.
- [`GLOSSARY.md`](GLOSSARY.md): the project's terms. [`docs/decisions/`](docs/decisions): decision records. [`docs/research/curriculum.md`](docs/research/curriculum.md): the lesson path and the Swedish chess terms.
- `src/features/` (play, coach, lessons, stickers, profiles, settings), `src/content/` (the lessons as data), `src/chess/` (move and tactic detectors), `src/engine/` (Stockfish in a Web Worker), `src/storage/` (IndexedDB).

## License

GPL-3.0-or-later. See [`LICENSE`](LICENSE). Stockfish and chessground, which this project uses, are GPL-3.0 as well.

Credits: chess pieces by Colin M.L. Burnett via [chessground](https://github.com/lichess-org/chessground), engine [Stockfish](https://stockfishchess.org/) 19 (lite, single-threaded WASM build), fonts Baloo 2 and Nunito. The owl, stickers and icons were made for this project.
