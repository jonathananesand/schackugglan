import { createEngineWorker } from './worker';

export interface EngineSmokeResult {
  engineName: string;
  /** Best move from the start position at depth 1. */
  startMove: string;
  /** Best move in a mate-in-1 position at depth 2. */
  mateMove: string;
}

const STEP_TIMEOUT_MS = 20_000;
const MATE_IN_1_FEN = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';

/** Sends one UCI command and resolves with every line up to and including the one matching `until`. */
function exchange(worker: Worker, command: string, until: RegExp): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const lines: string[] = [];
    const timer = setTimeout(() => finish(new Error(`No answer to "${command}"`)), STEP_TIMEOUT_MS);

    function finish(error?: Error, result?: string[]) {
      clearTimeout(timer);
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      if (error) reject(error);
      else resolve(result ?? lines);
    }
    function onMessage(event: MessageEvent<unknown>) {
      // While loading, the engine also posts progress objects. Only strings are UCI lines.
      if (typeof event.data !== 'string') return;
      lines.push(event.data);
      if (until.test(event.data)) finish();
    }
    function onError(event: ErrorEvent) {
      finish(new Error(event.message || 'The engine worker failed to start'));
    }

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    worker.postMessage(command);
  });
}

async function bestMove(worker: Worker, fen: string, depth: number): Promise<string> {
  worker.postMessage(`position fen ${fen}`); // no reply; commands are handled in order
  const lines = await exchange(worker, `go depth ${depth}`, /^bestmove /);
  const move = /^bestmove (\S+)/.exec(lines[lines.length - 1] ?? '')?.[1];
  if (!move) throw new Error('The engine did not return a move');
  return move;
}

export async function runEngineSmoke(): Promise<EngineSmokeResult> {
  const worker = createEngineWorker();
  try {
    const uci = await exchange(worker, 'uci', /^uciok$/);
    const engineName = uci.find((line) => line.startsWith('id name '))?.slice(8) ?? '';
    await exchange(worker, 'isready', /^readyok$/);
    const startMove = await bestMove(
      worker,
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      1,
    );
    const mateMove = await bestMove(worker, MATE_IN_1_FEN, 2);
    return { engineName, startMove, mateMove };
  } finally {
    worker.terminate();
  }
}
