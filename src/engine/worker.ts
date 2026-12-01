// Stockfish 19, lite NNUE, single-threaded (no cross-origin isolation needed, works on iPad).
// Vite emits both files as hashed assets and `?url` gives us the URL with the site's base path
// already applied, so this works from "/" in dev and from "/schackugglan/" on GitHub Pages.
import engineScriptUrl from 'stockfish/bin/stockfish-19-lite-single.js?url';
import engineWasmUrl from 'stockfish/bin/stockfish-19-lite-single.wasm?url';
import type { UciTransportFactory } from './engine';

/**
 * Starts the engine in a classic Web Worker. The engine script looks for its WASM file next to
 * itself with the same name, which Vite's hashed file names break. It also accepts the WASM URL
 * as the part after "#" in the worker URL, so we pass that explicitly.
 */
export function createEngineWorker(): Worker {
  const wasmUrl = new URL(engineWasmUrl, document.baseURI).href;
  return new Worker(`${engineScriptUrl}#${encodeURIComponent(wasmUrl)}`);
}

/** The engine wrapper's connection to the real Stockfish worker. */
export const workerTransport: UciTransportFactory = ({ onLine, onError }) => {
  const worker = createEngineWorker();
  // While loading, the engine also posts progress objects. Only strings are UCI lines.
  worker.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (typeof event.data === 'string') onLine(event.data);
  });
  worker.addEventListener('error', (event) => {
    onError(event.message || 'The engine worker failed to start');
  });
  return {
    send: (command) => worker.postMessage(command),
    terminate: () => worker.terminate(),
  };
};
