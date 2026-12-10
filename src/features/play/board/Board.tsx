import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { DrawBrushes, DrawShape } from 'chessground/draw';
import type { Key } from 'chessground/types';
import { useEffect, useMemo, useRef } from 'react';
import { positionInfo } from '../../../chess/moves';
import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.cburnett.css';
import './board.css';

/**
 * What to point out on the board for a hint, in squares ('e4') and a move, not in chessground's
 * words. Each square is ringed twice (dark, then yellow) so it shows on both colours of square
 * without red, and a move also gets an arrow. Nothing else about the board changes: the child can
 * still pick any piece.
 */
export interface BoardMarks {
  /** Squares to look at. */
  squares?: readonly string[];
  /** A move to try: both its squares are ringed and an arrow goes from the first to the second. */
  move?: readonly [from: string, to: string];
}

export interface BoardProps {
  fen: string;
  orientation: 'white' | 'black';
  /** Who may move pieces on this board. 'none' locks it (game over, or the engine is thinking). */
  movableColor: 'white' | 'black' | 'both' | 'none';
  lastMove?: readonly [string, string];
  /** Hints to show on the board. Cleared by leaving it out. */
  marks?: BoardMarks;
  /** Called after the player moves a piece. The parent decides what is legal and updates `fen`. */
  onMove: (from: string, to: string) => void;
  /**
   * Changing this puts the pieces back as `fen` has them, even when `fen` itself is the same: for
   * a move that was made on the board and then not accepted.
   */
  resetKey?: unknown;
  /** Accessible name for the board. */
  label?: string;
  className?: string;
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The only place that knows about chessground. It shows `fen` and reports moves; every rule
 * (legal moves, promotion, results) comes from src/chess. See docs/decisions/0002-board-library.md.
 */
export function Board({
  fen,
  orientation,
  movableColor,
  lastMove,
  marks,
  onMove,
  resetKey,
  label,
  className,
}: BoardProps) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const onMoveRef = useRef(onMove);

  useEffect(() => {
    onMoveRef.current = onMove;
  }, [onMove]);

  useEffect(() => {
    if (!host.current) return;
    const board = Chessground(host.current, {
      coordinates: true,
      disableContextMenu: true,
      // Nothing to draw by hand. The arrow of a hint is `currentColor`, the text colour (see
      // board.css), so it is a token and not a colour written here.
      drawable: {
        enabled: false,
        brushes: {
          hint: { key: 'hint', color: 'currentColor', opacity: 1, lineWidth: 12 },
        } as unknown as DrawBrushes, // chessground adds this one to its own brushes
      },
      premovable: { enabled: false },
      draggable: { showGhost: true },
      highlight: { lastMove: true, check: true },
      movable: {
        free: false,
        showDests: true,
        events: { after: (from, to) => onMoveRef.current(from, to) },
      },
    });
    api.current = board;
    return () => {
      board.destroy();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    const { turn, inCheck, destinations } = positionInfo(fen);
    api.current?.set({
      fen,
      orientation,
      turnColor: turn,
      check: inCheck,
      lastMove: lastMove ? ([...lastMove] as Key[]) : undefined,
      animation: { enabled: !prefersReducedMotion(), duration: 200 },
      // Only the side to move has destinations, so 'both' needs no extra filtering.
      movable: {
        color: movableColor === 'none' ? undefined : movableColor,
        dests: movableColor === 'none' ? new Map() : (destinations as Map<Key, Key[]>),
      },
    });
    // `resetKey` is only here to run this again.
  }, [fen, orientation, movableColor, lastMove, resetKey]);

  // By their content, so a new object with the same squares does not redraw.
  const marked = useMemo(() => JSON.stringify(marks ?? {}), [marks]);
  useEffect(() => {
    const { squares = [], move } = JSON.parse(marked) as BoardMarks;
    const rings = new Map<Key, string>();
    for (const square of [...squares, ...(move ?? [])]) rings.set(square as Key, 'hint-square');
    const arrow: DrawShape[] = move
      ? [{ orig: move[0] as Key, dest: move[1] as Key, brush: 'hint', modifiers: { hilite: true } }]
      : [];
    api.current?.set({ highlight: { custom: rings }, drawable: { autoShapes: arrow } });
  }, [marked]);

  // The wrapper leaves room on the left and bottom for the coordinates, which chessground draws
  // outside the board. The host inside it is the square board. The wrapper clips, because WebKit
  // keeps the old scrollable overflow of the transformed pieces after the window gets smaller
  // (turning a tablet, say) and the page would then scroll sideways.
  return (
    <div
      className={`overflow-clip ${className ?? ''}`}
      {...(label && { role: 'group', 'aria-label': label })}
      // Chessground remembers where the board is and only forgets it on a resize or a scroll. A text
      // above or below it that gets longer or shorter (the next prompt, a hint) moves the board
      // without either, and the taps would then land on the wrong squares. The pointer event comes
      // before the touch and mouse events that chessground listens to.
      onPointerDownCapture={() => api.current?.state.dom.bounds.clear()}
    >
      <div ref={host} className="mb-5 ml-5 aspect-square" />
    </div>
  );
}
