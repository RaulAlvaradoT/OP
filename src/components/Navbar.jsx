import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

export default function Navbar({ onCast }) {
  const { logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    // Leer el evento si ya fue capturado antes de que React montara
    if (window.__pwaInstallPrompt) {
      setInstallPrompt(window.__pwaInstallPrompt);
    }
    const handler = () => {
      if (window.__pwaInstallPrompt) setInstallPrompt(window.__pwaInstallPrompt);
    };
    window.addEventListener('pwaInstallReady', handler);
    return () => window.removeEventListener('pwaInstallReady', handler);
  }, []);

  function handleInstall() {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then(() => {
      setInstallPrompt(null);
      window.__pwaInstallPrompt = null;
    });
  }

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <nav className="sticky top-0 z-50 bg-[#0f0f0f]/90 backdrop-blur-md border-b border-gray-800/60 px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
      <h1 className="font-bangers text-4xl sm:text-5xl text-red-600 tracking-widest leading-none select-none">
        One Pace
      </h1>
      <div className="flex items-center gap-2">
        {/* Botón instalar PWA – solo visible cuando el browser lo permite */}
        {installPrompt && (
          <button
            onClick={handleInstall}
            title="Instalar app"
            className="p-2 text-gray-500 hover:text-red-400 border border-gray-700 hover:border-red-700 rounded-lg transition-colors duration-200"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
            </svg>
          </button>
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
