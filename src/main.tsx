import React from 'react';
import { createRoot } from 'react-dom/client';
import { startWebVitalsLogger } from './lib/perf';
import { initPwaInstallListeners } from './pwa/installStore';
import App from './App.tsx';
import './index.css';

// Capture Chromium beforeinstallprompt synchronously before React renders.
initPwaInstallListeners();

function mountApp() {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    console.error('HISAB BUDDY could not start: #root element is missing.');
    return;
  }

  createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );

  // Never hold the entire application behind optional translation/font chunks.
  // LanguageProvider loads Bengali resources after the first React render.
  window.requestAnimationFrame(() => {
    const splash = document.getElementById('hisab-boot-splash');
    if (!splash) return;
    splash.classList.add('hisab-splash-hide');
    window.setTimeout(() => splash.remove(), 220);
  });

  startWebVitalsLogger();
}

// Mount immediately. A slow or unavailable Bengali translation chunk must not
// leave the production site stuck on its boot splash.
mountApp();
