import { useState, useEffect } from 'react';

// El catálogo siempre se sirve desde /api/catalogo
const CATALOGO_URL = import.meta.env.VITE_CATALOGO_URL || '/api/catalogo';
const LS_KEY = 'onepace_catalogo_cache';

/**
 * useCatalogo
 *
 * Descarga el catálogo JSON desde la API.
 * Estrategia offline:
 *   1. Carga inmediata desde localStorage (si existe), para mostrar contenido
 *      sin esperar la red.
 *   2. Workbox (NetworkFirst) servirá la respuesta cacheada si hay SW activo.
 *   3. Guarda siempre la última respuesta exitosa en localStorage como
 *      segundo nivel de fallback.
 *
 * Retorna: { catalogo: Array, cargando: boolean, error: string|null }
 */
export function useCatalogo() {
  // Inicializar desde localStorage para evitar flash en modo offline.
  // Si el caché guardado no tiene la clave `video_url` en los episodios (formato
  // antiguo, previo a la integración del reproductor), se descarta para forzar
  // un fetch fresco y evitar que episodios con URL externa abran Pixeldrain.
  const [catalogo, setCatalogo] = useState(() => {
    try {
      const cached = localStorage.getItem(LS_KEY);
      if (!cached) return [];
      const parsed = JSON.parse(cached);
      // Validar que el primer episodio que tenga `id` también tenga la clave `video_url`
      const primerEp = parsed.flatMap((a) => a.episodios ?? []).find((e) => e.id);
      if (primerEp && !('video_url' in primerEp)) {
        // Caché viejo sin soporte de URL externa → descartar
        localStorage.removeItem(LS_KEY);
        return [];
      }
      return parsed;
    } catch {
      return [];
    }
  });
  const [cargando, setCargando] = useState(true);
  const [error, setError]       = useState(null);

  useEffect(() => {
    if (!CATALOGO_URL) {
      setError(
        'VITE_CATALOGO_URL no está configurada. ' +
        'Agrega la variable de entorno en tu archivo .env.'
      );
      setCargando(false);
      return;
    }

    const controller = new AbortController();

    fetch(CATALOGO_URL, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} al obtener el catálogo`);
        return res.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('El catálogo no es un array válido');
        setCatalogo(data);
        // Actualizar caché localStorage con la respuesta más reciente
        try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch { /* quota */ }
        setCargando(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        // Si hay datos en localStorage, no mostrar error; el catálogo ya está cargado
        const hasFallback = catalogo.length > 0;
        if (!hasFallback) setError(err.message);
        setCargando(false);
      });

    return () => controller.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { catalogo, cargando, error };
}
