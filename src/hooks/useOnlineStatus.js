import { useState, useEffect } from 'react';

/**
 * useOnlineStatus
 *
 * Detecta si el navegador tiene conexión a internet.
 * Escucha los eventos nativos 'online' y 'offline' del window.
 *
 * Retorna: boolean – true si hay conexión, false si está offline.
 */
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline  = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online',  handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online',  handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
