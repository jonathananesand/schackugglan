import type { UciTransport, UciTransportFactory } from './engine';

export interface ScriptedLine {
  move: string;
  cp?: number;
  mate?: number;
}

export interface FakeStockfishOptions {
  /** The lines the "engine" reports for a search, best first. Defaults to e2e4 at +30. */
  lines?: (fen: string, multiPv: number) => ScriptedLine[];
  /** What the next `go` does. 'silent' never answers, 'crash' makes the worker raise an error. */
  onGo?: () => 'answer' | 'silent' | 'crash';
}

/**
 * A stand-in for the Stockfish worker that speaks just enough UCI for the engine wrapper's tests.
 * It answers on a microtask, like a real worker answers after the message is posted.
 */
export function fakeStockfish(options: FakeStockfishOptions = {}) {
  const sent: string[] = [];
  let created = 0;
  let terminated = 0;

  const createTransport: UciTransportFactory = ({ onLine, onError }) => {
    created += 1;
    let fen = '';
    let multiPv = 1;
    let alive = true;
    const reply = (...lines: string[]) =>
      queueMicrotask(() => alive && lines.forEach((line) => onLine(line)));

    const transport: UciTransport = {
      send(command) {
        sent.push(command);
        if (command === 'uci') reply('id name FakeFish', 'uciok');
        else if (command === 'isready') reply('readyok');
        else if (command.startsWith('position fen ')) fen = command.slice('position fen '.length);
        else if (command.startsWith('setoption name MultiPV value ')) {
          multiPv = Number(command.split(' ').at(-1));
        } else if (command.startsWith('go')) {
          const behaviour = options.onGo?.() ?? 'answer';
          if (behaviour === 'crash') queueMicrotask(() => alive && onError('worker blew up'));
          if (behaviour !== 'answer') return;
          const lines = (options.lines?.(fen, multiPv) ?? [{ move: 'e2e4', cp: 30 }]).slice(
            0,
            multiPv,
          );
          reply(
            ...lines.map(
              ({ move, cp, mate }, index) =>
                `info depth 8 seldepth 10 multipv ${index + 1} score ${
                  mate === undefined ? `cp ${cp ?? 0}` : `mate ${mate}`
                } nodes 1000 nps 100000 time 10 pv ${move}`,
            ),
            `bestmove ${lines[0]?.move ?? '(none)'}`,
          );
        }
      },
      terminate() {
        alive = false;
        terminated += 1;
      },
    };
    return transport;
  };

  return {
    createTransport,
    /** Every command the wrapper has sent, in order. */
    sent,
    get workersStarted() {
      return created;
    },
    get workersTerminated() {
      return terminated;
    },
  };
}
