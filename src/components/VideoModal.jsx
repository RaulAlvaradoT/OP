import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * VideoModal – Reproductor de vídeo en página
 *
 * Props:
 *   episodio  {Object|null}  – { nombre, video_url } — null = cerrado
 *   arco      {Object|null}  – { nombre }
 *   onCerrar  {Function}     – callback para cerrar el modal
 */
export default function VideoModal({ episodio, arco, onCerrar }) {
  const videoRef = useRef(null);

  // Cerrar con Escape
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onCerrar();
    }
    if (episodio) {
      document.addEventListener('keydown', handleKey);
      // Bloquear scroll del body
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [episodio, onCerrar]);

  // Pausar y resetear el vídeo al cerrar
  function handleCerrar() {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    onCerrar();
  }

  return (
    <AnimatePresence>
      {episodio && (
        <motion.div
          key="video-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 backdrop-blur-sm p-4"
          onClick={(e) => { if (e.target === e.currentTarget) handleCerrar(); }}
        >
          <motion.div
            key="video-modal-content"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1,    y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-4xl flex flex-col gap-3"
          >
            {/* Cabecera */}
            <div className="flex items-center justify-between px-1">
              <div className="min-w-0">
                <p className="text-gray-500 text-xs uppercase tracking-widest truncate">
                  {arco?.nombre}
                </p>
                <p className="text-white font-bangers text-2xl leading-tight">
                  Episodio <span className="text-red-500">{episodio.nombre}</span>
                </p>
              </div>
              <button
                onClick={handleCerrar}
                aria-label="Cerrar reproductor"
                className="shrink-0 ml-4 p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Reproductor */}
            <div className="w-full bg-black rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10">
              <video
                ref={videoRef}
                src={episodio.video_url}
                controls
                autoPlay
                playsInline
                className="w-full max-h-[75vh] block"
                onError={() => {
                  /* El error se mostrará con los controles nativos del navegador */
                }}
              >
                Tu navegador no soporta la reproducción de vídeo.
              </video>
            </div>

            {/* Pie – hint para cerrar */}
            <p className="text-center text-gray-600 text-xs">
              Pulsa <kbd className="bg-white/10 text-gray-400 px-1.5 py-0.5 rounded text-[10px] font-mono">Esc</kbd> o haz clic fuera para cerrar
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
