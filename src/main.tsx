import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { App } from './app/App';
import './i18n';
import './styles/tokens.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

// Only in the build the browser tests use. Anywhere else this is a constant false and is dropped.
if (import.meta.env.VITE_E2E_HOOKS === '1') void import('./features/play/e2e-hook');

// HashRouter: GitHub Pages cannot serve deep links of a single-page app, and #/routes
// work from any sub-path and offline without redirect tricks.
createRoot(root).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
