# 0001: Stockfish build and how it is loaded

Status: accepted (2026-12-01), from the T4 spike. Checked in Chromium and WebKit against the production build served from `/schackugglan/`. Not yet checked from the deployed Pages URL or on a real tablet (see "Still to verify").

## Decision

Use the **`stockfish` npm package, version 19.0.1**, and ship only its **lite, single-threaded** build:

- `stockfish-19-lite-single.js` (28 KB) and `stockfish-19-lite-single.wasm` (1.8 MB).
- It reports itself as `Stockfish 19 Lite WASM`.
- Loaded in a classic Web Worker, only from the lazy game screen, through the engine wrapper in `src/engine/engine.ts` (T11).

## Why this build

| Option | Size | Needs cross-origin isolation | Verdict |
| --- | --- | --- | --- |
| Full (multi-threaded or single) | about 94 MB | yes / no | Too big for a tablet on first visit and for offline precache. |
| Lite, multi-threaded | 1.6 MB | **yes** | GitHub Pages cannot send the COOP and COEP headers, and iPad Safari is picky about it. |
| **Lite, single-threaded** | **1.7 MB** | **no** | Works on any static host, on iPad, and offline. Chosen. |
| ASM-JS | 3 MB | no | Slow and weak. A last resort only. |

The lite network is weaker than the full one, but it is far stronger than any child. Strength is not a problem here, and the levels are made weaker on purpose.

## How it is loaded (and why)

`src/engine/worker.ts` imports both files with Vite's `?url` suffix, so each is emitted as a hashed asset whose URL already includes the site's base path (`/schackugglan/assets/...`).

The engine script finds its WASM file by replacing `.js` with `.wasm` in its own URL. Vite's hashed names differ for the two files (`stockfish-19-lite-single-Z5sPOhoF.js` vs `...-CHXl9cTw.wasm`), so that default fails. The script also accepts the WASM URL as the part after `#` in the worker URL, so the worker is created as:

```ts
new Worker(`${engineScriptUrl}#${encodeURIComponent(absoluteWasmUrl)}`);
```

This is a documented behaviour of the package, not a patch. **Negative control:** with the `#...` part removed, the e2e test fails (the worker never answers `uci`), so the test does detect a broken engine load.

## What was verified

- `npm run e2e` (Chromium and WebKit) builds with `VITE_BASE=/schackugglan/`, serves it with `vite preview`, and, in the spike (T4), a diagnostics page showed that the worker answered `uci`, `isready`, a legal first move at `go depth 1`, and `a1a8` in a mate-in-1 position at `go depth 2`. Both browsers pass in about 1 to 2 seconds including the WASM load.
- The engine code is only in lazy chunks plus two assets (`e2e/engine-play.spec.ts` checks that a game for two never requests them). The entry bundle (319 KB) does not contain it.
- The lite build exposes `Skill Level` (0–20), `MultiPV` (1–256), `Hash`, `Move Overhead`, `UCI_LimitStrength` and `UCI_Elo`. `Threads` is fixed at 1.
- **Consequence for T12:** `UCI_Elo` has a minimum of 1320, which is still too strong for a 6-year-old. The lowest levels must therefore combine `Skill Level`, a depth cap and our own random-mistake chance (as already planned), not rely on `UCI_Elo`.

## Package notes

- The npm package is 205 MB unpacked because it contains all five builds, including two of about 99 MB. Only the lite single-threaded pair is imported, so only about 1.9 MB reaches `dist/`. The rest stays in `node_modules`.
- Installed from the public registry only (`registry.npmjs.org`, enforced by `.npmrc` and `npm run lint`).
- The Playwright browsers come from Playwright's own CDN (`cdn.playwright.dev`).

## License

- The engine is **GPL-3.0** (Stockfish, T. Romstad, M. Costalba, J. Kiiski, G. Linscott and contributors; WASM port by Nathan Rugg for Chess.com). The lite network is by Chris Bao (sscg13). The header in the shipped JS file already carries these credits.
- This matches our **GPL-3.0** repository license (decided in the spec). Because we distribute the engine, the complete source of the app must stay available. The repository is public, so it is.
- `docs/credits.md` (created with the other assets in T22) must list Stockfish.js 19.0.1, the upstream URLs and the license.

## Still to verify

- The same test against the deployed Pages URL: `E2E_BASE_URL=https://jonathananesand.github.io/schackugglan/ npm run e2e`. This checks that GitHub Pages serves `.wasm` as `application/wasm`.
- Engine speed and memory on the kids' tablets (Checkpoint D).
- The service worker caching of the WASM file (T21).
