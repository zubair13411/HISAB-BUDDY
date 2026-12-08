import React from 'react';
import { createRoot } from 'react-dom/client';
import { ensureBengaliLoaded, readInitialLanguage } from './i18n/LanguageProvider';
import { startWebVitalsLogger } from './lib/perf';
import { initPwaInstallListeners } from './pwa/installStore';
import App from './App.tsx';
import './index.css';

// Capture Chromium beforeinstallprompt synchronously before React renders
initPwaInstallListeners();

function mountApp() {
  const rootElement = document.getElementById('root')!;
  createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );

  // Smoothly dismiss the instant inline boot splash once React paints
  window.requestAnimationFrame(() => {
    const splash = document.getElementById('hisab-boot-splash');
    if (!splash) return;
    splash.classList.add('hisab-splash-hide');
    window.setTimeout(() => {
      splash.remove();
    }, 220);
  });

  startWebVitalsLogger();
}

if (readInitialLanguage() === 'bn') {
  void ensureBengaliLoaded().finally(mountApp);
} else {
  mountApp();
}
