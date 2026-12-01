import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { runEngineSmoke, type EngineSmokeResult } from '../engine/smoke';

type State =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'ok'; result: EngineSmokeResult }
  | { status: 'error'; message: string };

/**
 * Diagnostics page at #/engine-check. It is not linked from anywhere. It proves that the engine
 * worker starts from the deployed base path (see docs/decisions/0001-stockfish-build.md) and is
 * replaced by the real engine wrapper and game screen in T11 and T13.
 */
export function EngineCheckPage() {
  const { t } = useTranslation();
  const [state, setState] = useState<State>({ status: 'idle' });

  async function run() {
    setState({ status: 'running' });
    try {
      setState({ status: 'ok', result: await runEngineSmoke() });
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return (
    <Card className="flex w-full flex-col items-center gap-4 text-center">
      <h1 className="text-3xl font-extrabold">{t('engineCheck.title')}</h1>
      <Button onClick={run} disabled={state.status === 'running'}>
        {t('engineCheck.run')}
      </Button>
      <div role="status" data-testid="engine-status" data-state={state.status}>
        {state.status === 'running' && t('engineCheck.running')}
        {state.status === 'ok' && t('engineCheck.ok')}
        {state.status === 'error' && t('engineCheck.failed')}
      </div>
      {state.status === 'ok' && (
        <pre data-testid="engine-result" className="text-left">
          {JSON.stringify(state.result)}
        </pre>
      )}
      {state.status === 'error' && <pre data-testid="engine-error">{state.message}</pre>}
    </Card>
  );
}
