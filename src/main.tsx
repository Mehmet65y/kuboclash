import React from 'react';
import ReactDOM from 'react-dom/client';
import { applyDesignTokensToRoot } from './design/tokens';
import { App } from './ui/App';
import { ErrorBoundary, installGlobalErrorGuards } from './ui/ErrorBoundary';
import './styles.css';
import './styles/mobile/shell.css';
import './styles/mobile/arena.css';
import './styles/mobile/screens.css';

installGlobalErrorGuards();
applyDesignTokensToRoot();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
