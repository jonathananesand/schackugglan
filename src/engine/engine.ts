import { parseBestMove, parseInfo } from './uci';

/** The engine's view of a position, from the side to move. Mate scores also carry a centipawn value. */
export interface Score {
  /** Centipawns. A forced mate is ±(MATE_CP minus the plies to mate), so it sorts beyond any material score. */
  cp: number;
  /** Moves to mate: positive when the side to move mates, negative when it gets mated. */
  mate?: number;
}

export interface Line extends Score {
  /** UCI notation, e.g. `e2e4` or `e7e8q`. */
  move: string;
}

export interface SearchLimits {
  /** Stockfish's own Skill Level, 0 to 20. Leave out for full strength. */
  skill?: number;
  depth?: number;
  movetimeMs?: number;
}

export interface Engine {
  /** Starts the worker now rather than at the first question. Safe to call again. */
  init(): Promise<void>;
  /** Stockfish's own pick, weakened by `skill` if given. */
  bestMove(fen: string, limits: SearchLimits): Promise<string>;
  /** The best `multiPv` lines, best first. Their order is true strength, whatever the `skill`. */
  candidates(fen: string, limits: SearchLimits & { multiPv: number }): Promise<Line[]>;
  evaluate(fen: string, depth: number): Promise<Score>;
  /** Stops the worker. The engine starts a new one if it is asked something again. */
  dispose(): void;
}

export type EngineErrorCode =
  /** The worker did not answer in time. */
  | 'timeout'
  /** The worker failed to start, or died while working. */
  | 'crashed'
  /** The worker was stopped with `dispose` while a question was open. */
  | 'disposed'
  /** There is no legal move to find: the game is over. */
  | 'no-move';

export class EngineError extends Error {
  readonly code: EngineErrorCode;
  constructor(code: EngineErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = 'EngineError';
    this.code = code;
  }
}

/** One line in, one line out. The real one wraps a Web Worker, the tests use `fakeStockfish`. */
export interface UciTransport {
  send(command: string): void;
  terminate(): void;
}

export type UciTransportFactory = (handlers: {
  onLine: (line: string) => void;
  onError: (message: string) => void;
}) => UciTransport;

export interface EngineOptions {
  createTransport: UciTransportFactory;
  /** How long one question may take before the worker is given up on. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_DEPTH = 8;

export function createEngine({
  createTransport,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: EngineOptions): Engine {
  let transport: UciTransport | null = null;
  let initialised = false;
  /** The question being asked of the worker right now. */
  let active: { onLine(line: string): void; reject(error: EngineError): void } | null = null;
  /** Questions run one at a time, in the order they were asked. */
  let tail: Promise<unknown> = Promise.resolve();

  function stopWorker() {
    transport?.terminate();
    transport = null;
    initialised = false;
  }

  function fail(error: EngineError) {
    const current = active;
    active = null;
    stopWorker();
    current?.reject(error);
  }

  function worker(): UciTransport {
    if (transport) return transport;
    const created: UciTransport = createTransport({
      onLine: (line) => {
        if (transport === created) active?.onLine(line);
      },
      onError: (message) => {
        if (transport === created) fail(new EngineError('crashed', message));
      },
    });
    transport = created;
    return created;
  }

  /** Sends the commands, then collects every line the worker answers up to and including the one `isLast` accepts. */
  function ask(commands: string[], isLast: (line: string) => boolean): Promise<string[]> {
    return new Promise((resolve, reject) => {
      const lines: string[] = [];
      const timer = setTimeout(() => fail(new EngineError('timeout')), timeoutMs);
      active = {
        onLine(line) {
          lines.push(line);
          if (!isLast(line)) return;
          clearTimeout(timer);
          active = null;
          resolve(lines);
        },
        reject(error) {
          clearTimeout(timer);
          reject(error);
        },
      };
      try {
        const target = worker();
        for (const command of commands) target.send(command);
      } catch (error) {
        fail(new EngineError('crashed', error instanceof Error ? error.message : String(error)));
      }
    });
  }

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = tail.then(task, task);
    tail = result.catch(() => undefined);
    return result;
  }

  async function ensureReady() {
    if (initialised) return;
    await ask(['uci'], (line) => line === 'uciok');
    await ask(['isready'], (line) => line === 'readyok');
    initialised = true;
  }

  function search(fen: string, limits: SearchLimits, multiPv: number) {
    return enqueue(async () => {
      await ensureReady();
      const commands = [
        `setoption name Skill Level value ${limits.skill ?? 20}`,
        `setoption name MultiPV value ${multiPv}`,
        `position fen ${fen}`,
        goCommand(limits),
      ];
      const output = await ask(commands, (line) => line.startsWith('bestmove'));
      const best = parseBestMove(output.at(-1) ?? '');
      if (!best) throw new EngineError('no-move');
      return { best, lines: collectLines(output) };
    });
  }

  return {
    init: () => enqueue(ensureReady),
    bestMove: async (fen, limits) => (await search(fen, limits, 1)).best,
    candidates: async (fen, limits) => (await search(fen, limits, limits.multiPv)).lines,
    evaluate: async (fen, depth) => {
      const { lines } = await search(fen, { depth }, 1);
      const [top] = lines;
      if (!top) throw new EngineError('no-move');
      return { cp: top.cp, ...(top.mate !== undefined && { mate: top.mate }) };
    },
    dispose: () => fail(new EngineError('disposed')),
  };
}

/** Both limits may be given: the engine stops at whichever it reaches first. */
function goCommand({ depth, movetimeMs }: SearchLimits): string {
  const parts = ['go'];
  if (depth !== undefined) parts.push(`depth ${depth}`);
  if (movetimeMs !== undefined) parts.push(`movetime ${movetimeMs}`);
  if (parts.length === 1) parts.push(`depth ${DEFAULT_DEPTH}`);
  return parts.join(' ');
}

/** The last report for each line number: later reports are deeper, so they replace earlier ones. */
function collectLines(output: string[]): Line[] {
  const byRank = new Map<number, Line>();
  for (const text of output) {
    const info = parseInfo(text);
    if (info) byRank.set(info.rank, info.line);
  }
  return [...byRank.entries()].sort(([a], [b]) => a - b).map(([, line]) => line);
}
