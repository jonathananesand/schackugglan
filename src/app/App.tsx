import { lazy, Suspense } from 'react';
import { Outlet, Route, Routes } from 'react-router';
import { ErrorBoundary } from './ErrorBoundary';
import { HomePage } from './HomePage';
import { NotFound } from './NotFound';

// Loaded lazily so the engine and board code stay out of the first-screen bundle.
const EngineCheckPage = lazy(() =>
  import('./EngineCheckPage').then((m) => ({ default: m.EngineCheckPage })),
);

const BoardCheckPage = lazy(() =>
  import('./BoardCheckPage').then((m) => ({ default: m.BoardCheckPage })),
);

function AppShell() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center gap-6 p-3 sm:p-6">
      <Outlet />
    </main>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route
            path="engine-check"
            element={
              <Suspense fallback={null}>
                <EngineCheckPage />
              </Suspense>
            }
          />
          <Route
            path="board-check"
            element={
              <Suspense fallback={null}>
                <BoardCheckPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}
