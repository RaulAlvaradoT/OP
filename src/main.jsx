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
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
