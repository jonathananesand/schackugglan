# Schackugglan design handoff

Everything Claude Code needs to bring the new owl identity into the app.

## How to use it

1. Unzip and copy this folder into the repo as `docs/design/`.
2. Start Claude Code in the repo root and give it this prompt:

   > Read docs/design/HANDOFF.md and follow it. Start with Phase 0 and show me your plan before changing any code.

3. Review its Phase 0 plan, say go, and let it work through the phases. It will stop to ask you before Phase 7 (board colours).
4. When it's done, upload `docs/design/social-preview.png` under GitHub › Settings › General › Social preview.

## What's here

- `HANDOFF.md`: the implementation brief for Claude Code
- `assets/`: SVG artwork, interface icons and pre-rendered PNG icons
- `tokens/brand.css`: colour, type and spacing tokens
- `public/manifest.webmanifest`: web app manifest
- `templates/`, `scripts/`: mood model and the social preview renderer
- `reference/overview.png`: every asset at a glance
- `source/generate.py`: regenerates the SVGs if you want to tweak the artwork (`python3 source/generate.py assets`)

The artwork is yours to license. The repo is GPL-3.0; if you'd like others to reuse the mascot under different terms, a note such as CC BY-SA 4.0 for `docs/design/assets/` is a common choice.
