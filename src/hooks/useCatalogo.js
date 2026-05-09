import { useState, useEffect } from 'react';

// El catálogo siempre se sirve desde /api/catalogo
const CATALOGO_URL = import.meta.env.VITE_CATALOGO_URL || '/api/catalogo';

/**
 * useCatalogo
 *
 * Descarga el catálogo JSON desde GitHub Raw al montar el componente.
 * Retorna: { catalogo: Array, cargando: boolean, error: string|null }
 */
export function useCatalogo() {
  const [catalogo, setCatalogo] = useState([]);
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
        setCargando(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
          setCargando(false);
        }
      });

    // Cancelar la petición si el componente se desmonta antes de recibir respuesta
    return () => controller.abort();
  }, []);

  return { catalogo, cargando, error };
}
