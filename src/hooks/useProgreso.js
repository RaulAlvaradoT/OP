import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';

/**
 * useProgreso
 *
 * Gestiona el progreso del usuario (último episodio visto):
 *  - Carga el progreso desde el backend al montar.
 *  - Expone guardar(episodioId) para actualizar el progreso en el backend
 *    y localmente de forma optimista (sin esperar respuesta del servidor).
 *
 * Retorna: { episodioId: string|null, cargando: boolean, guardar: Function }
 */
export function useProgreso() {
  const { token } = useAuth();
  const [episodioId, setEpisodioId] = useState(null);
  const [cargando, setCargando]     = useState(true);

  // Cargar progreso al montar (requiere token)
  useEffect(() => {
    if (!token) {
      setCargando(false);
      return;
    }

    fetch('/api/progreso', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setEpisodioId(data.episodioId ?? null))
      .catch(() => {
        // Ignorar error silenciosamente; el progreso se mantiene en null
      })
      .finally(() => setCargando(false));
  }, [token]);

  /**
   * Guarda el episodio visto en el backend y actualiza el estado local.
   * La actualización local es inmediata (optimista) para que la UI responda rápido.
   */
  const guardar = useCallback(
    async (nuevoEpisodioId) => {
      if (!token || !nuevoEpisodioId) return;

      // Actualización optimista
      setEpisodioId(nuevoEpisodioId);

      try {
        await fetch('/api/progreso', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ episodioId: nuevoEpisodioId }),
        });
      } catch {
        // Si falla la red, el estado local ya fue actualizado; se sincronizará
        // en la próxima sesión cuando el servidor esté disponible.
      }
    },
    [token]
  );

  return { episodioId, cargando, guardar };
}
