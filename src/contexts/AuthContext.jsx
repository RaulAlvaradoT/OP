import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

/** Decodifica el payload de un JWT (sin verificar firma, solo lectura en cliente) */
function decodificarJWT(token) {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch {
    return {};
  }
}

export function AuthProvider({ children }) {
  const [token, setToken]             = useState(null);
  const [verificando, setVerificando] = useState(true);
  const [isAdmin, setIsAdmin]         = useState(false);

  useEffect(() => {
    const tokenGuardado = localStorage.getItem('token');

    if (!tokenGuardado) {
      setVerificando(false);
      return;
    }

    fetch('/api/progreso', {
      headers: { Authorization: `Bearer ${tokenGuardado}` },
    })
      .then((res) => {
        if (res.ok) {
          setToken(tokenGuardado);
          setIsAdmin(decodificarJWT(tokenGuardado).is_admin === true);
        } else {
          localStorage.removeItem('token');
        }
      })
      .catch(() => {
        setToken(tokenGuardado);
        setIsAdmin(decodificarJWT(tokenGuardado).is_admin === true);
      })
      .finally(() => setVerificando(false));
  }, []);

  const login = useCallback((nuevoToken) => {
    localStorage.setItem('token', nuevoToken);
    setToken(nuevoToken);
    setIsAdmin(decodificarJWT(nuevoToken).is_admin === true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setIsAdmin(false);
  }, []);

  return (
    <AuthContext.Provider value={{ token, verificando, isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
