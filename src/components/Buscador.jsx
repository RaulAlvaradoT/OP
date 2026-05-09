import { useState, useRef, useEffect } from 'react';

/**
 * Buscador.jsx – Buscador global de episodios
 *
 * Filtra episodios de todos los arcos por número de episodio o ID de Pixeldrain.
 * Muestra un dropdown con los resultados.
 * Al seleccionar un resultado, abre el episodio en Pixeldrain y registra el progreso.
 *
 * Props:
 *   catalogo {Array}    – Catálogo completo de arcos y episodios
 *   onVer    {Function} – Callback al seleccionar un episodio (registrar progreso)
 */
export default function Buscador({ catalogo, onVer }) {
  const [query, setQuery]         = useState('');
  const [abierto, setAbierto]     = useState(false);
  const contenedorRef             = useRef(null);

  // Calcular resultados filtrados (máx. 10)
  const resultados =
    query.trim().length > 0
      ? catalogo
          .flatMap((arco) =>
            arco.episodios
              .filter(
                (ep) =>
                  ep.nombre.toLowerCase().includes(query.toLowerCase()) ||
                  ep.id.toLowerCase().includes(query.toLowerCase())
              )
              .map((ep) => ({ arco, ep }))
          )
          .slice(0, 10)
      : [];

  // Cerrar el dropdown al hacer clic fuera
  useEffect(() => {
    function handleClickFuera(e) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target)) {
        setAbierto(false);
      }
    }
    document.addEventListener('mousedown', handleClickFuera);
    return () => document.removeEventListener('mousedown', handleClickFuera);
  }, []);

  function handleChange(e) {
    setQuery(e.target.value);
    setAbierto(true);
  }

  function handleSeleccionar(ep) {
    const url = `https://pixeldrain.com/u/${ep.id}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onVer(ep.id);
    setQuery('');
    setAbierto(false);
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      setAbierto(false);
      setQuery('');
    }
  }

  const mostrarDropdown = abierto && query.trim().length > 0;

  return (
    <div ref={contenedorRef} className="relative w-full max-w-md">
      {/* Campo de búsqueda */}
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m0 0A7 7 0 1116.65 16.65z" />
        </svg>

        <input
          type="search"
          value={query}
          onChange={handleChange}
          onFocus={() => setAbierto(true)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar episodio por número o ID..."
          aria-label="Buscar episodios"
          autoComplete="off"
          className="
            w-full bg-[#1a1a1a] border border-gray-700 rounded-xl
            pl-10 pr-4 py-2.5
            text-white placeholder-gray-600
            text-sm
            focus:outline-none focus:border-red-600
            transition-colors duration-200
          "
        />

        {/* Botón limpiar */}
        {query && (
          <button
            onClick={() => { setQuery(''); setAbierto(false); }}
            aria-label="Limpiar búsqueda"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Dropdown de resultados */}
      {mostrarDropdown && (
        <ul
          role="listbox"
          aria-label="Resultados de búsqueda"
          className="
            absolute top-full mt-1 left-0 right-0
            bg-[#1e1e1e] border border-gray-700/80 rounded-xl
            overflow-hidden shadow-2xl z-50
            max-h-72 overflow-y-auto
          "
        >
          {resultados.length === 0 ? (
            <li className="px-4 py-3 text-gray-500 text-sm text-center">
              Sin resultados para "{query}"
            </li>
          ) : (
            resultados.map(({ arco, ep }) => (
              <li key={ep.id} role="option">
                <button
                  onClick={() => handleSeleccionar(ep)}
                  className="
                    w-full text-left px-4 py-3
                    hover:bg-gray-800/70
                    transition-colors duration-150
                    flex items-center gap-3
                    border-b border-gray-800/50 last:border-0
                  "
                >
                  {/* Número de episodio */}
                  <span className="font-bangers text-2xl text-red-500 w-10 flex-shrink-0 text-center leading-none">
                    {ep.nombre}
                  </span>

                  {/* Info */}
                  <div className="min-w-0">
                    <p className="text-white text-sm font-medium truncate">{arco.nombre}</p>
                    <p className="text-gray-500 text-xs truncate">ID: {ep.id}</p>
                  </div>

                  {/* Ícono externo */}
                  <svg
                    className="w-3.5 h-3.5 text-gray-600 flex-shrink-0 ml-auto"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
