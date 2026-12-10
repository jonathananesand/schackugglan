import { lazy, Suspense, useEffect } from 'react';
import { Outlet, Route, Routes } from 'react-router';
import { reloadWhenAnotherTabRestores } from '../features/settings/other-tabs';
import { ErrorBoundary } from './ErrorBoundary';
import { HomePage } from './HomePage';
import { NotFound } from './NotFound';

// Loaded lazily so the engine and board code stay out of the first-screen bundle.
const GameScreen = lazy(() =>
  import('../features/play/GameScreen').then((m) => ({ default: m.GameScreen })),
);

const SetupScreen = lazy(() =>
  import('../features/play/SetupScreen').then((m) => ({ default: m.SetupScreen })),
);

const LessonScreen = lazy(() =>
  import('../features/lessons/LessonScreen').then((m) => ({ default: m.LessonScreen })),
);

const ProgressPath = lazy(() =>
  import('../features/lessons/ProgressPath').then((m) => ({ default: m.ProgressPath })),
);

const StickerBook = lazy(() =>
  import('../features/stickers/StickerBook').then((m) => ({ default: m.StickerBook })),
);

const SettingsScreen = lazy(() =>
  import('../features/settings/SettingsScreen').then((m) => ({ default: m.SettingsScreen })),
);

const ProfilePicker = lazy(() =>
  import('../features/profiles/ProfilePicker').then((m) => ({ default: m.ProfilePicker })),
);

const CreateProfile = lazy(() =>
  import('../features/profiles/CreateProfile').then((m) => ({ default: m.CreateProfile })),
);

const EditProfile = lazy(() =>
  import('../features/profiles/EditProfile').then((m) => ({ default: m.EditProfile })),
);

function AppShell() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center gap-6 p-3 sm:p-6">
      <Outlet />
    </main>
  );
}

export function App() {
  // A backup restored in another tab changes the data under this one: start again from it.
  useEffect(() => reloadWhenAnotherTabRestores(), []);
  return (
    <ErrorBoundary>
      <Routes>
        {/* The game screen lays out the whole page itself, so it sits outside the shell. */}
        <Route
          path="play"
          element={
            <Suspense fallback={null}>
              <GameScreen />
            </Suspense>
          }
        />
        <Route
          path="play/new"
          element={
            <Suspense fallback={null}>
              <SetupScreen />
            </Suspense>
          }
        />
        <Route
          path="lessons"
          element={
            <Suspense fallback={null}>
              <ProgressPath />
            </Suspense>
          }
        />
        <Route
          path="lessons/:id"
          element={
            <Suspense fallback={null}>
              <LessonScreen />
            </Suspense>
          }
        />
        <Route
          path="stickers"
          element={
            <Suspense fallback={null}>
              <StickerBook />
            </Suspense>
          }
        />
        <Route
          path="settings"
          element={
            <Suspense fallback={null}>
              <SettingsScreen />
            </Suspense>
          }
        />
        <Route
          path="profiles"
          element={
            <Suspense fallback={null}>
              <ProfilePicker />
            </Suspense>
          }
        />
        <Route
          path="profiles/new"
          element={
            <Suspense fallback={null}>
              <CreateProfile />
            </Suspense>
          }
        />
        <Route
          path="profiles/:id/edit"
          element={
            <Suspense fallback={null}>
              <EditProfile />
            </Suspense>
          }
        />
        {/* The start screen fills the page with its own colour, so it sits outside the shell too. */}
        <Route index element={<HomePage />} />
        <Route element={<AppShell />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}
