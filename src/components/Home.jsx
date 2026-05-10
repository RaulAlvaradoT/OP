import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './Navbar.jsx';
import ContinuarViendo from './ContinuarViendo.jsx';
import ArcoCard from './ArcoCard.jsx';
import ArcoDetalle from './ArcoDetalle.jsx';
import Buscador from './Buscador.jsx';
import Spinner from './Spinner.jsx';
import { useCatalogo } from '../hooks/useCatalogo.js';
import { useProgreso } from '../hooks/useProgreso.js';

export default function Home() {
  const { catalogo, cargando, error } = useCatalogo();
  const { episodioId, guardar }       = useProgreso();

  // Arco seleccionado (objeto completo) o null
  const [arcoSel, setArcoSel] = useState(null);

  // Modal de aviso Chromecast
  const [mostrarCast, setMostrarCast] = useState(false);

  return (
    <div className="min-h-screen bg-[#0f0f0f]">
      {/* ── Navbar (solo visible en la grid) ── */}
      <AnimatePresence>
        {!arcoSel && (
          <motion.div
            key="navbar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Navbar onCast={() => setMostrarCast(true)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Vista de detalle del arco (overlay full-screen) ── */}
      <AnimatePresence>
        {arcoSel && (
          <ArcoDetalle
            key={arcoSel.nombre}
            arco={arcoSel}
            onVolver={() => setArcoSel(null)}
            progresoId={episodioId}
            onVer={guardar}
          />
        )}
      </AnimatePresence>

      {/* ── Contenido principal (grid) ── */}
      <AnimatePresence>
        {!arcoSel && (
          <motion.main
            key="home-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
          >
            {/* ── Buscador global ── */}
            <div className="mb-8">
              {!cargando && !error && (
                <Buscador catalogo={catalogo} onVer={guardar} />
              )}
            </div>

            {/* ── Sección "Continuar viendo" ── */}
            {!cargando && !error && (
              <ContinuarViendo episodioId={episodioId} catalogo={catalogo} />
            )}

            {/* ── Catálogo de arcos ── */}
            {cargando ? (
              <Spinner texto="Cargando catálogo..." />
            ) : error ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <svg className="w-12 h-12 text-red-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                  />
                </svg>
                <p className="text-red-400 font-medium mb-2">Error al cargar el catálogo</p>
                <p className="text-gray-500 text-sm max-w-sm">{error}</p>
              </div>
            ) : catalogo.length === 0 ? (
              <div className="text-center py-24 text-gray-600">
                <p>El catálogo está vacío.</p>
              </div>
            ) : (
              <section aria-label="Catálogo de arcos">
                <h2 className="font-bangers text-3xl text-gray-200 tracking-wide mb-6">Arcos</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                  {catalogo.map((arco, idx) => (
                    <ArcoCard
                      key={`${arco.nombre}-${idx}`}
                      arco={arco}
                      index={idx}
                      progresoId={episodioId}
                      onSeleccionar={setArcoSel}
                    />
                  ))}
                </div>
              </section>
            )}
          </motion.main>
        )}
      </AnimatePresence>

      {/* ── Modal aviso Chromecast ── */}
      {mostrarCast && (
        <div
          className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cast-titulo"
          onClick={() => setMostrarCast(false)}
        >
          <div
            className="bg-[#1a1a1a] border border-gray-700/60 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-gray-800 rounded-xl p-2">
                <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M1 18v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm18-7H5c-1.1 0-2 .9-2 2v3h2v-3h14v14h-5v2h5c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zM1 10v2c4.97 0 9 4.03 9 9h2c0-6.08-4.93-11-11-11z" />
                </svg>
              </div>
              <h3 id="cast-titulo" className="font-bangers text-2xl text-white">Transmitir a TV</h3>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed mb-2">
              Los enlaces de Pixeldrain no admiten transmisión directa vía API de Cast.
            </p>
            <p className="text-gray-400 text-sm leading-relaxed">Para ver en tu TV:</p>
            <ol className="mt-2 space-y-1 text-sm text-gray-300 list-decimal list-inside">
              <li>Abre el episodio en una pestaña nueva.</li>
              <li>Haz clic en el ícono de <strong className="text-white">Transmitir</strong> en Chrome (menú ⋮ → Transmitir…).</li>
              <li>Selecciona tu dispositivo Chromecast.</li>
            </ol>
            <p className="mt-4 text-gray-600 text-xs">
              Nota: la integración directa quedará lista cuando los videos tengan URLs de streaming.
            </p>
            <button
              onClick={() => setMostrarCast(false)}
              className="mt-5 w-full bg-gray-700 hover:bg-gray-600 text-white text-sm font-medium py-2.5 rounded-xl transition-colors duration-200"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
