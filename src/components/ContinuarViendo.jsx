/**
 * ContinuarViendo.jsx – Tarjeta de "Continuar viendo"
 *
 * Muestra el último episodio guardado con la portada de su arco.
 * Si no hay progreso o el id no coincide con el catálogo, no renderiza nada.
 *
 * Props:
 *   episodioId {string|null} – ID del último episodio visto (clave Pixeldrain)
 *   catalogo   {Array}       – Array de arcos del catálogo
 */
export default function ContinuarViendo({ episodioId, catalogo }) {
  if (!episodioId || !catalogo.length) return null;

  // Buscar el episodio en el catálogo
  let arcoEncontrado   = null;
  let episodioEncontrado = null;

  for (const arco of catalogo) {
    const ep = arco.episodios.find((e) => e.id === episodioId);
    if (ep) {
      arcoEncontrado    = arco;
      episodioEncontrado = ep;
      break;
    }
  }

  if (!arcoEncontrado || !episodioEncontrado) return null;

  const url = `https://pixeldrain.com/u/${episodioId}`;

  return (
    <section className="mb-8" aria-label="Continuar viendo">
      <h2 className="font-bangers text-2xl text-gray-300 tracking-wide mb-3">
        Continuar viendo
      </h2>

      <div className="
        bg-[#1a1a1a] border border-gray-700/60 rounded-2xl overflow-hidden
        flex flex-col sm:flex-row gap-0
        max-w-md
        group
      ">
        {/* Imagen de portada del arco */}
        <div className="sm:w-36 flex-shrink-0 relative overflow-hidden">
          {arcoEncontrado.portada ? (
            <img
              src={arcoEncontrado.portada}
              alt={arcoEncontrado.nombre}
              className="w-full h-28 sm:h-full object-cover"
            />
          ) : (
            <div className="w-full h-28 sm:h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
              <span className="font-bangers text-4xl text-gray-600">OP</span>
            </div>
          )}
          {/* Overlay rojo sutil */}
          <div className="absolute inset-0 bg-red-950/20" />
        </div>

        {/* Información */}
        <div className="flex flex-col justify-between p-4 flex-1 min-w-0">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-widest mb-1 font-medium">
              {arcoEncontrado.nombre}
            </p>
            <p className="text-white font-semibold text-lg leading-tight">
              Episodio{' '}
              <span className="font-bangers text-2xl text-red-500">
                {episodioEncontrado.nombre}
              </span>
            </p>
          </div>

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="
              mt-3 inline-flex items-center gap-2
              bg-red-600 hover:bg-red-500 active:bg-red-700
              text-white text-sm font-semibold
              px-4 py-2 rounded-lg
              transition-colors duration-200
              self-start
            "
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            Continuar
          </a>
        </div>
      </div>
    </section>
  );
}
