import { useState } from 'react';
import TarjetaEpisodio from './TarjetaEpisodio.jsx';

const EP_POR_PAGINA = 20;

/**
 * ArcoCard.jsx – Card estilo Netflix de un arco
 *
 * Muestra la portada del arco como card grande. Al hacer clic se expande
 * un drawer con la cuadrícula de episodios debajo de la fila de cards.
 *
 * Props:
 *   arco       {Object}   – { nombre, portada, episodios[] }
 *   expandido  {boolean}  – si el drawer está abierto
 *   onToggle   {Function} – callback para abrir/cerrar
 *   progresoId {string}   – ID del episodio en progreso
 *   onVer      {Function} – callback al marcar episodio como visto
 */
export default function ArcoCard({ arco, expandido, onToggle, progresoId, onVer }) {
  const [pagina, setPagina] = useState(0);

  const total        = arco.episodios.length;
  const inicio       = pagina * EP_POR_PAGINA;
  const fin          = Math.min(inicio + EP_POR_PAGINA, total);
  const totalPaginas = Math.ceil(total / EP_POR_PAGINA);

  const tieneProgreso = arco.episodios.some((e) => e.id === progresoId);

  function handleToggle() {
    if (expandido) setPagina(0);
    onToggle();
  }

  const progreso = arco.episodios.findIndex((e) => e.id === progresoId);
  const pct = progreso >= 0 ? Math.round(((progreso + 1) / total) * 100) : 0;

  return (
    <div className="flex flex-col">
      {/* ── Card ── */}
      <button
        onClick={handleToggle}
        aria-expanded={expandido}
        className={`
          group relative rounded-xl overflow-hidden aspect-video
          focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-[#0f0f0f]
          transition-transform duration-200 hover:scale-105 active:scale-100
          ${expandido ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-[#0f0f0f] scale-105' : ''}
        `}
      >
        {/* Portada */}
        {arco.portada ? (
          <img
            src={arco.portada}
            alt={arco.nombre}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-800 via-gray-850 to-gray-900 flex items-center justify-center">
            <span className="font-bangers text-5xl text-gray-600">OP</span>
          </div>
        )}

        {/* Gradiente inferior siempre visible */}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

        {/* Nombre del arco */}
        <div className="absolute inset-x-0 bottom-0 p-3">
          <p className="font-bangers text-white text-xl leading-tight drop-shadow-lg line-clamp-2 text-left">
            {arco.nombre}
          </p>
          <p className="text-gray-400 text-xs mt-0.5 text-left">
            {total} ep.
          </p>
        </div>

        {/* Barra de progreso */}
        {tieneProgreso && pct > 0 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-gray-700/60">
            <div
              className="h-full bg-red-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}

        {/* Punto rojo si tiene progreso */}
        {tieneProgreso && (
          <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 shadow-lg" title="Aquí te quedaste" />
        )}

        {/* Overlay hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200" />

        {/* Chevron */}
        <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="bg-black/50 backdrop-blur-sm rounded-full p-1">
            <svg
              className={`w-3.5 h-3.5 text-white transition-transform duration-300 ${expandido ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </button>

      {/* ── Drawer de episodios (se expande debajo) ── */}
      {expandido && (
        <div className="mt-2 animate-slide-down">
          {/* Paginación */}
          {totalPaginas > 1 && (
            <div className="flex items-center justify-between mb-3">
              <button
                onClick={() => setPagina((p) => Math.max(0, p - 1))}
                disabled={pagina === 0}
                className="text-xs px-3 py-1.5 rounded-lg border border-gray-700 text-gray-300 hover:border-red-600 hover:text-red-400 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                ← Ant.
              </button>
              <span className="text-gray-600 text-xs">{inicio + 1}–{fin} / {total}</span>
              <button
                onClick={() => setPagina((p) => (p + 1 < totalPaginas ? p + 1 : p))}
                disabled={pagina + 1 >= totalPaginas}
                className="text-xs px-3 py-1.5 rounded-lg border border-gray-700 text-gray-300 hover:border-red-600 hover:text-red-400 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                Sig. →
              </button>
            </div>
          )}

          {/* Episodios */}
          <div className="grid grid-cols-2 gap-2">
            {arco.episodios.slice(inicio, fin).map((ep) => (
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
    </div>
  );
}
