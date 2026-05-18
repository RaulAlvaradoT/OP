import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

// Capturar el evento de instalación PWA.
// NO llamamos e.preventDefault() para que Chrome Android muestre
// su mini-banner nativo automáticamente.
// Guardamos el evento para que el botón de la Navbar también pueda dispararlo.
window.__pwaInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  window.__pwaInstallPrompt = e;
  window.dispatchEvent(new Event('pwaInstallReady'));
});

// Desregistrar SWs obsoletos de versiones anteriores (p.ej. /serviceWorker.js)
// para que no bloqueen la instalación de la PWA en Chrome/Edge
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const reg of registrations) {
      const swUrl = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
      // Eliminar cualquier SW que NO sea el actual /sw.js
      if (swUrl && !swUrl.endsWith('/sw.js')) {
        reg.unregister();
      }
    }
  });

  // Cuando el SW se actualiza y toma el control, recargar la página para
  // cargar los nuevos bundles JS.
  let _swReloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (_swReloading) return;
    _swReloading = true;
    window.location.reload();
  });
}

// ── Detección de versión obsoleta (fix para Android PWA) ────────────────────────
// Compara la versión del servidor (siempre va por red, nunca desde SW cache)
// con la última vista por el cliente. Si difieren, limpia todas las cachés
// del SW y recarga para garantizar que se carga el bundle correcto.
async function checkServerVersion() {
  try {
    const resp = await fetch('/api/version', { cache: 'no-store' });
    if (!resp.ok) return;
    const { version } = await resp.json();
    const stored = localStorage.getItem('app_server_version');
    if (stored && stored !== version) {
      // Nueva versión detectada: limpiar cachés del SW y recargar
      localStorage.setItem('app_server_version', version);
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      window.location.reload();
      return;
    }
    localStorage.setItem('app_server_version', version);
  } catch (_) {
    // Sin red: no hacer nada, se intentará en el próximo foco
  }
}

checkServerVersion();

// Verificar también cada vez que la app vuelve al foco (Android PWA home screen)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    checkServerVersion();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((reg) => reg.update()).catch(() => {});
    }
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
