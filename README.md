<p align="center">
  <img src="docs/design/assets/logo-mark.svg" alt="Schackugglan" width="120" height="120">
</p>

# Schackugglan

A free, open-source Swedish chess coach for kids. It runs in the browser with no backend, no accounts and no tracking.

- Requirements: [`SPEC.md`](SPEC.md)
- Plan and tasks: [`tasks/plan.md`](tasks/plan.md), [`tasks/todo.md`](tasks/todo.md)
- Research: [`docs/research/curriculum.md`](docs/research/curriculum.md)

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
npm run e2e         # builds with the /schackugglan/ base path and tests it in Chromium and WebKit
```

## License

GPL-3.0-or-later. See [`LICENSE`](LICENSE). Stockfish and chessground, which this project uses, are GPL-3.0 as well.
