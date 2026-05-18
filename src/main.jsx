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
  // cargar los nuevos bundles JS. Sin esto, el usuario puede seguir viendo
  // código antiguo aunque el SW haya cambiado (problema común en PWAs).
  let _swReloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (_swReloading) return;
    _swReloading = true;
    window.location.reload();
  });

  // En Android (PWA instalada en home screen), el SW no comprueba actualizaciones
  // automáticamente cuando la app vuelve al foco. Forzar la comprobación aquí
  // asegura que el ciclo skipWaiting → controllerchange → reload ocurra.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      navigator.serviceWorker.ready.then((reg) => reg.update()).catch(() => {});
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
