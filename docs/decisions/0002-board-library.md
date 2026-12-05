# 0002: Chessground for the board

Status: **provisional** (2026-12-01) until the user has tried it on the kids' real tablets at Checkpoint B. Checked so far only in Chromium and WebKit under Playwright device emulation (touch events, tablet and phone screens).

## Decision

Use **`chessground` 9.2.1** (the board of lichess.org) behind one React component, `src/features/play/board/Board.tsx`. The user chose it over `react-chessboard`; the two were not compared.

## Why

- **License:** GPL-3.0-or-later, the same as this repository. No friction.
- **Touch:** tap-to-move, drag, legal-move dots and capture rings are built in. It is used daily on phones and tablets by Lichess.
- **No dependencies, plain DOM.** A small React wrapper (about 70 lines) is enough, so the app owns its state and chessground only draws it. `react-chessboard` brings its own state model on top.
- **Rules stay ours.** The board shows a FEN and a map of legal moves from `src/chess` (T5, chess.js) and reports `from` and `to`. It never decides what is legal.

## How it is used

- `Board` props: `fen`, `orientation`, `movableColor` (`white`, `black`, `both`, `none`), `lastMove`, `onMove(from, to)`. Nothing from chessground leaks out of the file, so the library can be swapped.
- `positionInfo(fen)` in `src/chess/moves.ts` supplies whose turn it is, whether the king is in check, and every legal destination.
- Free moves, premoves, drawing arrows by right-click and the context menu are off. Animation is off when the system asks for reduced motion.
- Colors come from our tokens (`board.css`). Legal moves are dots, captures are rings (not color alone). A king in check gets an amber glow, **not red**, which would read as "wrong" to a young child.
- Hints (T19): `Board` takes `marks?: { squares?: string[]; move?: [from, to] }`, in squares and not in chessground's words. Squares get the `hint-square` class through `highlight.custom` (a dark ring and a yellow ring, `board.css`); a move gets the same rings on both squares plus one arrow (`drawable.autoShapes`, brush `hint`, drawn in the text colour with chessground's white edge). Free drawing by hand stays off.
- Coordinates sit outside the board (chessground's own layout) in room the wrapper leaves on the left and bottom.
- The board code is lazy-loaded with its route, so it is not in the entry bundle.

## Pieces and license

- The **cburnett** set (Colin M.L. Burnett), which ships inside the `chessground` package as embedded SVG. Lichess lists it as **GPLv2+** (`lila/COPYING.md`: `public/piece/cburnett`), which is compatible with our GPL-3.0.
- It is the classic, instantly recognisable look, which suits learning to read a board. A rounder or bolder set could be swapped in later if the kids prefer. Lichess's other sets are mixed (Apache-2.0, AGPLv3+, and some not free), so each would need its own license check.
- `docs/credits.md` (T22) must list chessground 9.2.1 (GPL-3.0-or-later) and the cburnett pieces (GPLv2+).

## Measured

| What | Size |
| --- | --- |
| Board chunk (chessground, Board, trial page), JS, at T6 | 67.6 KB, 23.2 KB gzip |
| Board CSS (includes the 12 embedded piece SVGs) | 15.4 KB, 4.0 KB gzip |
| Entry bundle | 319.6 KB (unchanged by the board) |

Square size on the trial page (`e2e/board.spec.ts`, measured per project):

| Screen | Square |
| --- | --- |
| iPad (gen 11), portrait | 66.8 px |
| Galaxy Tab S9, portrait | 64.8 px |
| Desktop | 60 px |
| **Phone, 360 px wide** | **36.9 px** |

Tablets are comfortably above the 48 px tap-target goal. A 360 px phone cannot be: eight squares across a 360 px screen is 45 px at the very most, and the coordinates and margins take some of that. 360 px is the supported floor, not the target (the kids use tablets), so this is accepted for now. The test guards a floor of 36 px so it cannot silently get worse. If the user finds phone play too cramped, hide the coordinates below 400 px and use the full width.

## What the tests cover

`e2e/board.spec.ts` runs in Chromium, WebKit and three device projects (`android-tablet`, `ipad`, `phone-360`) with real touch taps: select and see the dots, move, ignore an illegal tap, a full game to checkmate and a locked board afterwards, flipping, a pointer drag, a finger drag (Chromium, scripted through CDP), square size and no sideways scroll.

## Known gaps and risks

1. **Keyboard and screen readers.** Chessground is pointer-only: pieces cannot be reached with the keyboard and nothing is announced. The spec requires keyboard and screen-reader use (WCAG 2.1 AA). **Handled in T7:** a "Flytta med tangentbordet" panel beside the board (pick a piece and a destination from two lists, then Flytta) and an `aria-live` sentence for every move. The board itself stays pointer-only. T23 checks the whole path with axe.
2. **Touch drag on iPad is not tested.** Playwright can script a finger drag only in Chromium. Tap-to-move is tested on the iPad profile, drag-on-iPad is a real-device item for Checkpoint B.
3. **Out of sync after an ignored move.** The board moves the piece itself, then calls `onMove`, and the parent must answer by changing the position. T7 handles the case where it cannot answer yet (a promotion piece is still to be chosen) by locking the board, which makes it re-apply the real position, so the pawn snaps back until a piece is chosen. A cancelled picker therefore leaves the board correct. A very fast second tap in the gap before React updates is ignored, which the e2e test waits out. A person cannot tap that quickly.
4. **Trial page.** The throwaway `#/board-check` page was replaced by the real game screen at `#/play` in T7. `e2e/board.spec.ts` now runs against it.
5. **Real tablets.** Touch feel, drag distance, accidental taps by a 6-year-old and iPad Safari quirks need the kids' tablets (Checkpoint B). If the board feels wrong, the choice is reversible because it sits behind one component.
