import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import Login from './components/Login.jsx';
import Home from './components/Home.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import Spinner from './components/Spinner.jsx';
import { useOnlineStatus } from './hooks/useOnlineStatus.js';

function RutaProtegida({ children }) {
  const { token, verificando } = useAuth();
  if (verificando) return <Spinner fullScreen texto="Verificando sesión..." />;
  if (!token) return <Navigate to="/" replace />;
  return children;
}

function RutaAdmin({ children }) {
  const { token, verificando, isAdmin } = useAuth();
  if (verificando) return <Spinner fullScreen texto="Verificando sesión..." />;
  if (!token) return <Navigate to="/" replace />;
  if (!isAdmin) return <Navigate to="/home" replace />;
  return children;
}

export default function App() {
  const isOnline = useOnlineStatus();
  // Mostrar banner offline solo si vuelve a conectarse (evitar flash en carga inicial)
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) setWasOffline(true);
  }, [isOnline]);

  return (
    <AuthProvider>
      {/* Banner offline – aparece en la parte superior cuando no hay conexión */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-0 inset-x-0 z-[9999] flex items-center justify-center gap-2 bg-yellow-500/95 text-black text-sm font-medium py-2 px-4 shadow-lg"
        >
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M18.364 5.636a9 9 0 010 12.728M15.536 8.464a5 5 0 010 7.072M12 12h.01M8.464 15.536a5 5 0 010-7.072M5.636 18.364a9 9 0 010-12.728" />
          </svg>
          Sin conexión — mostrando contenido guardado
        </div>
      )}
      {/* Banner "volviste a conectar" – flash breve */}
      {isOnline && wasOffline && (
        <OnlineRestoredBanner />
      )}
      <Routes>
        <Route path="/" element={<Login />} />

        <Route
          path="/home"
          element={<RutaProtegida><Home /></RutaProtegida>}
        />

        <Route
          path="/admin"
          element={<RutaAdmin><AdminPanel /></RutaAdmin>}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

/** Banner verde transitorio que aparece al recuperar conexión */
function OnlineRestoredBanner() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-0 inset-x-0 z-[9999] flex items-center justify-center gap-2 bg-green-600/95 text-white text-sm font-medium py-2 px-4 shadow-lg"
    >
      <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
      Conexión restablecida
    </div>
  );
}
