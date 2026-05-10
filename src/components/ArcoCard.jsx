import { motion } from 'framer-motion';

/**
 * ArcoCard.jsx – Card de arco (solo visual, sin drawer).
 * Al hacer clic llama a onSeleccionar para abrir ArcoDetalle.
 *
 * Props:
 *   arco           {Object}   – { nombre, portada, episodios[] }
 *   progresoId     {string}   – ID del episodio en progreso
 *   onSeleccionar  {Function} – callback al hacer clic
 *   index          {number}   – posición en el grid (para stagger)
 */
export default function ArcoCard({ arco, progresoId, onSeleccionar, index = 0 }) {
  const total        = arco.episodios.length;
  const tieneProgreso = arco.episodios.some((e) => e.id === progresoId);
  const progresoIdx   = arco.episodios.findIndex((e) => e.id === progresoId);
  const pct = progresoIdx >= 0 ? Math.round(((progresoIdx + 1) / total) * 100) : 0;

  return (
    <motion.button
      onClick={() => onSeleccionar(arco)}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04, ease: 'easeOut' }}
      whileHover={{ scale: 1.04, transition: { duration: 0.18 } }}
      whileTap={{ scale: 0.98 }}
      className="group relative rounded-xl overflow-hidden bg-[#1a1a1a] text-left focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-[#0f0f0f] flex flex-col w-full"
    >
      {/* Portada 16:9 */}
      <div className="aspect-video w-full relative overflow-hidden">
        {arco.portada ? (
          <img
            src={arco.portada}
            alt={arco.nombre}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-800 via-gray-850 to-gray-900 flex items-center justify-center">
            <span className="font-bangers text-5xl text-gray-600">OP</span>
          </div>
        )}

        {/* Overlay hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors duration-300" />

        {/* Icono play en hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="bg-white/15 backdrop-blur-sm rounded-full p-3 border border-white/20">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>

        {/* Punto de progreso */}
        {tieneProgreso && (
          <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 shadow-lg ring-2 ring-red-500/30" title="Aquí te quedaste" />
        )}

        {/* Barra de progreso */}
        {tieneProgreso && pct > 0 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-gray-700/60">
            <div className="h-full bg-red-500" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>

      {/* Info: nombre + episodios */}
      <div className="px-3 py-2.5 border-t border-gray-800/60">
        <p className="font-bangers text-white text-xl leading-tight line-clamp-2 group-hover:text-red-400 transition-colors duration-200">
          {arco.nombre}
        </p>
        <p className="text-gray-500 text-xs mt-0.5">
          {total} ep.{tieneProgreso && pct > 0 ? ` · ${pct}% visto` : ''}
        </p>
      </div>
    </motion.button>
  );
}


  return (
    <div className="flex flex-col">
      {/* ── Card ── */}
      <button
        onClick={handleToggle}
        aria-expanded={expandido}
        className={`
          group relative rounded-xl overflow-hidden
          focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-[#0f0f0f]
          transition-transform duration-200 hover:scale-105 active:scale-100
          bg-[#1a1a1a]
          ${expandido ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-[#0f0f0f] scale-105' : ''}
        `}
      >
        {/* Portada 16:9 */}
        <div className="aspect-video w-full relative overflow-hidden">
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
        </div>

        {/* Nombre e info debajo de la portada */}
        <div className="px-3 py-2.5 text-left border-t border-gray-800/60">
          <p className="font-bangers text-white text-xl leading-tight line-clamp-2 group-hover:text-red-400 transition-colors">
            {arco.nombre}
          </p>
          <p className="text-gray-500 text-xs mt-0.5">
            {total} ep.{tieneProgreso && pct > 0 ? ` · ${pct}% visto` : ''}
          </p>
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
