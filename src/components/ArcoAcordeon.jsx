import { useState } from 'react';
import TarjetaEpisodio from './TarjetaEpisodio.jsx';

// Cuántos episodios mostrar por "página" dentro del acordeón
const EP_POR_PAGINA = 16;

/**
 * ArcoAcordeon.jsx – Acordeón de un arco del catálogo
 *
 * Muestra la cabecera del arco (portada + nombre + episodios totales).
 * Al expandirse, muestra la cuadrícula de episodios con paginación interna.
 * Los botones Anterior / Siguiente navegan entre páginas sin cerrar el acordeón.
 *
 * Props:
 *   arco      {Object}   – { nombre, portada, episodios[] }
 *   expandido {boolean}  – si el acordeón está abierto
 *   onToggle  {Function} – callback para abrir/cerrar
 *   progresoId {string}  – ID del episodio en progreso (para resaltarlo)
 *   onVer     {Function} – callback al marcar un episodio como visto
 */
export default function ArcoAcordeon({ arco, expandido, onToggle, progresoId, onVer }) {
  const [pagina, setPagina] = useState(0);

  const total  = arco.episodios.length;
  const inicio = pagina * EP_POR_PAGINA;
  const fin    = Math.min(inicio + EP_POR_PAGINA, total);
  const totalPaginas = Math.ceil(total / EP_POR_PAGINA);

  const episodiosPagina = arco.episodios.slice(inicio, fin);

  // ¿Algún episodio de este arco tiene el progreso del usuario?
  const tieneProgreso = arco.episodios.some((e) => e.id === progresoId);

  function handleToggle() {
    // Resetear paginación al cerrar
    if (expandido) setPagina(0);
    onToggle();
  }

  function anterior() {
    setPagina((p) => Math.max(0, p - 1));
  }

  function siguiente() {
    setPagina((p) => (p + 1 < totalPaginas ? p + 1 : p));
  }

  return (
    <article className="border border-gray-800/60 rounded-2xl overflow-hidden">
      {/* ── Cabecera del acordeón ── */}
      <button
        onClick={handleToggle}
        aria-expanded={expandido}
        className="
          w-full flex items-center gap-4 p-4
          bg-[#1a1a1a] hover:bg-[#212121]
          transition-colors duration-200
          text-left focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-inset
        "
      >
        {/* Portada del arco */}
        <div className="w-24 h-14 flex-shrink-0 rounded-lg overflow-hidden relative">
          {arco.portada ? (
            <img
              src={arco.portada}
              alt={arco.nombre}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center">
              <span className="font-bangers text-2xl text-gray-500">OP</span>
            </div>
          )}
        </div>

        {/* Nombre + contador */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bangers text-2xl sm:text-3xl text-white tracking-wide truncate">
              {arco.nombre}
            </h3>
            {/* Punto de progreso */}
            {tieneProgreso && (
              <span className="flex-shrink-0 w-2.5 h-2.5 rounded-full bg-red-500" title="Aquí te quedaste" />
            )}
          </div>
          <p className="text-gray-500 text-sm mt-0.5">
            {total} episodio{total !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Flecha indicadora */}
        <svg
          className={`w-5 h-5 text-gray-500 flex-shrink-0 transition-transform duration-300 ${expandido ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* ── Contenido expandido ── */}
      {expandido && (
        <div className="bg-[#141414] border-t border-gray-800/60 p-4 animate-slide-down">
          {/* Navegación de páginas (solo si hay más de EP_POR_PAGINA episodios) */}
          {totalPaginas > 1 && (
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={anterior}
                disabled={pagina === 0}
                className="
                  text-sm px-4 py-2 rounded-lg
                  border border-gray-700 text-gray-300
                  hover:border-red-600 hover:text-red-400
                  disabled:opacity-30 disabled:pointer-events-none
                  transition-colors duration-200
                "
              >
                ← Anterior
              </button>

              <span className="text-gray-500 text-xs">
                {inicio + 1}–{fin} de {total}
                {totalPaginas > 1 && ` · Pág. ${pagina + 1} / ${totalPaginas}`}
              </span>

              <button
                onClick={siguiente}
                disabled={pagina + 1 >= totalPaginas}
                className="
                  text-sm px-4 py-2 rounded-lg
                  border border-gray-700 text-gray-300
                  hover:border-red-600 hover:text-red-400
                  disabled:opacity-30 disabled:pointer-events-none
                  transition-colors duration-200
                "
              >
                Siguiente →
              </button>
            </div>
          )}

          {/* Cuadrícula responsiva de episodios */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {episodiosPagina.map((ep) => (
              <TarjetaEpisodio
                key={ep.id}
                episodio={ep}
                arco={arco}
                esProgreso={ep.id === progresoId}
                onVer={onVer}
              />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
