import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ensureAnonymousUser } from './services/auth.api';
import { subscribeToReports } from './services/reports.api';
import { useTrackerStore } from './stores/useTrackerStore';

async function initializeApp() {
  const store = useTrackerStore.getState();

  try {
    const user = await ensureAnonymousUser();
    if (user?.id) store.setUserId(user.id);
  } catch (error) {
    console.error('Could not start an anonymous session:', error);
    store.addLog('COULD NOT START SESSION — REPORTING DISABLED', 'warn');
  }

  // Render immediately; the first data load resolves in the background so a slow
  // network never blocks the map from appearing.
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );

  store.loadReports();

  subscribeToReports(
    (report) => useTrackerStore.getState().upsertReportFromRealtime(report),
    (report) => useTrackerStore.getState().upsertReportFromRealtime(report)
  );
}

initializeApp();
