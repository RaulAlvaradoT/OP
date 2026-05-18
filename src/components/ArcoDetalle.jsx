import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import TarjetaEpisodio from './TarjetaEpisodio.jsx';
import VideoModal from './VideoModal.jsx';

const EP_POR_PAGINA = 24;

// Variantes de animación
const heroVariants = {
  hidden:  { opacity: 0, scale: 1.08 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit:    { opacity: 0, scale: 0.97, transition: { duration: 0.3, ease: 'easeIn' } },
};

const contentVariants = {
  hidden:  { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, delay: 0.15, ease: 'easeOut' } },
  exit:    { opacity: 0, y: 20, transition: { duration: 0.25 } },
};

const containerVariants = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.035, delayChildren: 0.3 } },
};

const itemVariants = {
  hidden:  { opacity: 0, y: 20, scale: 0.95 },
  visible: { opacity: 1, y: 0,  scale: 1, transition: { duration: 0.3, ease: 'easeOut' } },
};

export default function ArcoDetalle({ arco, onVolver, progresoId, onVer }) {
  const [pagina, setPagina] = useState(0);
  const [epReproduciendo, setEpReproduciendo] = useState(null);

  function handleReproducir(ep) {
    onVer(ep.id); // registrar progreso
    setEpReproduciendo(ep);
  }

  const total        = arco.episodios.length;
  const inicio       = pagina * EP_POR_PAGINA;
  const fin          = Math.min(inicio + EP_POR_PAGINA, total);
  const totalPaginas = Math.ceil(total / EP_POR_PAGINA);

  const progresoIdx = arco.episodios.findIndex((e) => e.id === progresoId);
  const pct = progresoIdx >= 0 ? Math.round(((progresoIdx + 1) / total) * 100) : 0;

  // Bloquear scroll del body mientras está abierto
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Reiniciar página al cambiar arco
  useEffect(() => { setPagina(0); }, [arco.nombre]);

  function irAPagina(n) {
    setPagina(n);
    // Scroll al inicio del grid suavemente
    document.getElementById('ep-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <motion.div
      key="arco-detalle"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-40 bg-[#0f0f0f] overflow-y-auto"
    >
      {/* ── Hero ── */}
      <motion.div
        variants={heroVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="relative w-full"
        style={{ minHeight: '52vh' }}
      >
        {/* Imagen de fondo */}
        {arco.portada ? (
          <img
            src={arco.portada}
            alt={arco.nombre}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ filter: 'brightness(0.55)' }}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black" />
        )}

        {/* Gradientes */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f0f] via-[#0f0f0f]/30 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0f0f0f]/70 via-transparent to-transparent" />

        {/* Botón Volver */}
        <motion.button
          onClick={onVolver}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.35 }}
          className="absolute top-5 left-5 flex items-center gap-2 bg-black/50 hover:bg-black/70 backdrop-blur-sm text-white text-sm font-medium px-4 py-2 rounded-full border border-white/10 hover:border-white/30 transition-all"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Arcos
        </motion.button>

        {/* Info del arco */}
        <div className="absolute inset-x-0 bottom-0 px-6 sm:px-10 pb-8 max-w-3xl">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.45, ease: 'easeOut' }}
            className="font-bangers text-5xl sm:text-7xl text-white tracking-wide drop-shadow-2xl leading-none"
          >
            {arco.nombre}
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4 }}
            className="flex items-center gap-4 mt-3 flex-wrap"
          >
            <span className="text-gray-300 text-sm font-medium">{total} episodios</span>
            {pct > 0 && (
              <>
                <span className="text-gray-600">·</span>
                <span className="text-red-400 text-sm">{pct}% visto</span>
                {/* Barra de progreso inline */}
                <div className="flex-1 max-w-[140px] h-1 bg-gray-700/60 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ delay: 0.5, duration: 0.6, ease: 'easeOut' }}
                    className="h-full bg-red-500 rounded-full"
                  />
                </div>
              </>
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* ── Episodios ── */}
      <motion.div
        variants={contentVariants}
        initial="hidden"
        animate="visible"
        className="px-4 sm:px-8 lg:px-12 pb-16"
        id="ep-grid"
      >
        {/* Header sección + paginación arriba */}
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <h2 className="font-bangers text-2xl text-gray-300 tracking-wide">
            {totalPaginas > 1
              ? `Episodios ${inicio + 1}–${fin} de ${total}`
              : `${total} Episodios`}
          </h2>
          {totalPaginas > 1 && (
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPaginas }, (_, i) => (
                <button
                  key={i}
                  onClick={() => irAPagina(i)}
                  className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                    i === pagina
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grid de episodios con animación stagger */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`pagina-${pagina}`}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3"
          >
            {arco.episodios.slice(inicio, fin).map((ep) => (
              <motion.div key={ep.id} variants={itemVariants}>
                <TarjetaEpisodio
                  episodio={ep}
                  arco={arco}
                  esProgreso={ep.id === progresoId}
                  onVer={onVer}
                  onReproducir={handleReproducir}
                />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>

        {/* Paginación abajo */}
        {totalPaginas > 1 && (
          <div className="flex items-center justify-center gap-3 mt-8">
            <button
              onClick={() => irAPagina(Math.max(0, pagina - 1))}
              disabled={pagina === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-700 text-gray-300 hover:border-red-600 hover:text-red-400 disabled:opacity-30 disabled:pointer-events-none transition-all text-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Anterior
            </button>
            <span className="text-gray-600 text-sm">{pagina + 1} / {totalPaginas}</span>
            <button
              onClick={() => irAPagina(Math.min(totalPaginas - 1, pagina + 1))}
              disabled={pagina + 1 >= totalPaginas}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-700 text-gray-300 hover:border-red-600 hover:text-red-400 disabled:opacity-30 disabled:pointer-events-none transition-all text-sm"
            >
              Siguiente
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </motion.div>
      {/* Reproductor de vídeo embebido (solo para episodios con URL externa) */}
      <VideoModal
        episodio={epReproduciendo}
        arco={arco}
        onCerrar={() => setEpReproduciendo(null)}
      />
    </motion.div>
  );
}
