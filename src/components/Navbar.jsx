import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

// Detecta si la app ya está corriendo instalada (standalone)
function esStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export default function Navbar({ onCast }) {
  const { logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [installPrompt, setInstallPrompt] = useState(null);
  const [standalone, setStandalone]       = useState(esStandalone);
  const [showGuide, setShowGuide]         = useState(false);
  const guideRef = useRef(null);

  useEffect(() => {
    if (window.__pwaInstallPrompt) setInstallPrompt(window.__pwaInstallPrompt);

    const onReady = () => {
      if (window.__pwaInstallPrompt) setInstallPrompt(window.__pwaInstallPrompt);
    };
    window.addEventListener('pwaInstallReady', onReady);

    // Si el usuario instala la app desde el prompt nativo, ocultamos el botón
    const onInstalled = () => { setStandalone(true); setInstallPrompt(null); };
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('pwaInstallReady', onReady);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Cerrar guía al hacer clic fuera
  useEffect(() => {
    if (!showGuide) return;
    function handleOutside(e) {
      if (guideRef.current && !guideRef.current.contains(e.target)) {
        setShowGuide(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [showGuide]);

  function handleInstallClick() {
    if (installPrompt) {
      // Prompt nativo disponible (Brave, Chrome tras engagement, etc.)
      installPrompt.prompt();
      installPrompt.userChoice.then(() => {
        setInstallPrompt(null);
        window.__pwaInstallPrompt = null;
      });
    } else {
      // Fallback: mostrar guía manual
      setShowGuide((v) => !v);
    }
  }

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  // Detectar browser para mostrar instrucciones específicas
  const ua = navigator.userAgent;
  const isIOS    = /iphone|ipad|ipod/i.test(ua);
  const isSafari = isIOS && /safari/i.test(ua) && !/crios|fxios/i.test(ua);

  return (
    <nav className="sticky top-0 z-50 bg-[#0f0f0f]/90 backdrop-blur-md border-b border-gray-800/60 px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
      <h1 className="font-bangers text-4xl sm:text-5xl text-red-600 tracking-widest leading-none select-none">
        One Pace
      </h1>
      <div className="flex items-center gap-2">

        {/* ── Botón instalar PWA – visible siempre que no esté ya instalada ── */}
        {!standalone && (
          <div className="relative" ref={guideRef}>
            <button
              onClick={handleInstallClick}
              title="Instalar app"
              className="p-2 text-gray-500 hover:text-red-400 border border-gray-700 hover:border-red-700 rounded-lg transition-colors duration-200"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
              </svg>
            </button>

            {/* Guía de instalación manual (se muestra cuando no hay prompt nativo) */}
            {showGuide && !installPrompt && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-[#1c1c1c] border border-gray-700 rounded-xl shadow-xl p-4 text-sm text-gray-300 z-50">
                <p className="font-semibold text-white mb-2">Instalar One Pace</p>
                {isSafari ? (
                  <p>Toca el botón <span className="text-blue-400">Compartir ↑</span> y luego <span className="text-blue-400">"Añadir a pantalla de inicio"</span>.</p>
                ) : isIOS ? (
                  <p>Abre esta página en <span className="text-blue-400">Safari</span>, toca Compartir ↑ → "Añadir a pantalla de inicio".</p>
                ) : (
                  <p>Toca el menú <span className="text-gray-200">⋮</span> del navegador y selecciona <span className="text-gray-200">"Instalar app"</span> o <span className="text-gray-200">"Añadir a pantalla de inicio"</span>.</p>
                )}
                <button
                  onClick={() => setShowGuide(false)}
                  className="mt-3 text-xs text-gray-600 hover:text-gray-400"
                >
                  Cerrar
                </button>
              </div>
            )}
          </div>
        )}

        {isAdmin && (
          <button
            onClick={() => navigate('/admin')}
            title="Panel de administración"
            className="p-2 text-gray-500 hover:text-red-400 border border-gray-700 hover:border-red-700 rounded-lg transition-colors duration-200"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        )}
        <button
          onClick={() => { window.location.href = '/api/reset'; }}
          title="Limpiar caché y actualizar"
          className="p-2 text-gray-500 hover:text-red-400 border border-gray-700 hover:border-red-700 rounded-lg transition-colors duration-200"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
        <button
          onClick={handleLogout}
          title="Cerrar sesión"
          className="p-2 text-gray-500 hover:text-red-400 border border-gray-700 hover:border-red-700 rounded-lg transition-colors duration-200"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>
    </nav>
  );
}

