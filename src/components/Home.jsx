import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './Navbar.jsx';
import ContinuarViendo from './ContinuarViendo.jsx';
import ArcoCard from './ArcoCard.jsx';
import ArcoDetalle from './ArcoDetalle.jsx';
import Spinner from './Spinner.jsx';
import { useCatalogo } from '../hooks/useCatalogo.js';
import { useProgreso } from '../hooks/useProgreso.js';

export default function Home() {
  const { catalogo, cargando, error } = useCatalogo();
  const { episodioId, guardar }       = useProgreso();

  // Arco seleccionado (objeto completo) o null
  const [arcoSel, setArcoSel] = useState(null);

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
            <Navbar />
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
            {/* ── Sección "Continuar viendo" ── */}
            {!cargando && !error && (
              <ContinuarViendo episodioId={episodioId} catalogo={catalogo} onAbrirArco={setArcoSel} />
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
                <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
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
    </div>
  );
}
