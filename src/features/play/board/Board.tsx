import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';
import { useEffect, useRef } from 'react';
import { positionInfo } from '../../../chess/moves';
import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.cburnett.css';
import './board.css';

export interface BoardProps {
  fen: string;
  orientation: 'white' | 'black';
  /** Who may move pieces on this board. 'none' locks it (game over, or the engine is thinking). */
  movableColor: 'white' | 'black' | 'both' | 'none';
  lastMove?: readonly [string, string];
  /** Called after the player moves a piece. The parent decides what is legal and updates `fen`. */
  onMove: (from: string, to: string) => void;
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
  onMove,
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
      drawable: { enabled: false },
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
  }, [fen, orientation, movableColor, lastMove]);

  // The wrapper leaves room on the left and bottom for the coordinates, which chessground draws
  // outside the board. The host inside it is the square board. The wrapper clips, because WebKit
  // keeps the old scrollable overflow of the transformed pieces after the window gets smaller
  // (turning a tablet, say) and the page would then scroll sideways.
  return (
    <div
      className={`overflow-clip ${className ?? ''}`}
      {...(label && { role: 'group', 'aria-label': label })}
    >
      <div ref={host} className="mb-5 ml-5 aspect-square" />
    </div>
  );
}
