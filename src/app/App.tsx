import { Outlet, Route, Routes } from 'react-router';
import { ErrorBoundary } from './ErrorBoundary';
import { HomePage } from './HomePage';
import { NotFound } from './NotFound';

function AppShell() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center gap-6 p-6">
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
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}
