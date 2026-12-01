import { Chess } from 'chess.js';
import type { Engine, Line, SearchLimits } from './engine';

/**
 * An engine for tests that answers at once from a script. By default it ranks the legal moves in
 * chess.js order, each 10 centipawns worse than the one before, so the first is "best".
 */
export class FakeEngine implements Engine {
  readonly asked: { fen: string; limits: SearchLimits & { multiPv?: number } }[] = [];

  constructor(private readonly script?: (fen: string) => Line[]) {}

  private lines(fen: string): Line[] {
    if (this.script) return this.script(fen);
    return new Chess(fen).moves({ verbose: true }).map((move, index) => ({
      move: move.from + move.to + (move.promotion ?? ''),
      cp: -10 * index,
    }));
  }

  init() {
    return Promise.resolve();
  }
  bestMove(fen: string, limits: SearchLimits) {
    this.asked.push({ fen, limits });
    const [best] = this.lines(fen);
    return best ? Promise.resolve(best.move) : Promise.reject(new Error('no legal move'));
  }
  candidates(fen: string, limits: SearchLimits & { multiPv: number }) {
    this.asked.push({ fen, limits });
    return Promise.resolve(this.lines(fen).slice(0, limits.multiPv));
  }
  evaluate(fen: string) {
    return Promise.resolve({ cp: this.lines(fen)[0]?.cp ?? 0 });
  }
  dispose() {}
}
