import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import './lib/install';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support in production builds only, so development always serves fresh code.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
  });
}

// After a new release the old page's chunks are gone from the server: reload once to get the new ones.
window.addEventListener('vite:preloadError', (e) => {
  if (sessionStorage.getItem('ia-reloaded') === location.href) return;
  e.preventDefault();
  sessionStorage.setItem('ia-reloaded', location.href);
  location.reload();
});
