import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { Card } from '../components/Card';

function ErrorFallback() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl items-center justify-center p-6">
      <Card role="alert" className="text-center">
        <h1 className="text-3xl font-extrabold">{t('errors.generic.title')}</h1>
        <p className="mt-2 text-ink-muted">{t('errors.generic.body')}</p>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          {t('errors.generic.reload')}
        </Button>
      </Card>
    </main>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    return this.state.failed ? <ErrorFallback /> : this.props.children;
  }
}
