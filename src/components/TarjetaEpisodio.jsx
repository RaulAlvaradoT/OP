/**
 * TarjetaEpisodio.jsx – Tarjeta individual de episodio
 *
 * Al hacer clic:
 *  - Si el episodio tiene video_url: llama a onReproducir para abrir el reproductor interno.
 *  - Si no: abre el enlace de Pixeldrain en pestaña nueva y registra progreso con onVer.
 *
 * Props:
 *   episodio     {Object}   – { nombre: string, id: string, video_url?: string }
 *   arco         {Object}   – { nombre: string, portada: string, episodios: Array }
 *   esProgreso   {boolean}  – true si este episodio es el último visto
 *   onVer        {Function} – callback al ver el episodio (Pixeldrain)
 *   onReproducir {Function} – callback para abrir el reproductor interno (video_url)
 */
export default function TarjetaEpisodio({ episodio, arco, esProgreso, onVer, onReproducir }) {
  const tieneUrlDirecta = Boolean(episodio.video_url);

  function handleClick() {
    if (tieneUrlDirecta) {
      onReproducir?.(episodio);
    } else {
      window.open(`https://pixeldrain.com/u/${episodio.id}`, '_blank', 'noopener,noreferrer');
      onVer(episodio.id);
    }
  }

  return (
    <button
      onClick={handleClick}
      title={`Ver episodio ${episodio.nombre} – ${arco.nombre}`}
      aria-label={`Episodio ${episodio.nombre} de ${arco.nombre}`}
      className={`
        relative group w-full aspect-video rounded-xl overflow-hidden
        text-left focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-[#141414]
        transition-transform duration-200 hover:scale-105 active:scale-100
        ${esProgreso ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-[#141414]' : ''}
      `}
    >
      {/* Imagen de fondo: portada del arco o gradiente placeholder */}
      {arco.portada ? (
        <img
          src={arco.portada}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-gray-800 via-gray-850 to-gray-900" />
      )}

      {/* Overlay oscuro con transición al hover */}
      <div className="absolute inset-0 bg-black/55 group-hover:bg-black/35 transition-colors duration-200" />

      {/* Número del episodio (centrado) */}
      <div className="absolute inset-0 flex flex-col items-center justify-center p-2">
        <span className="font-bangers text-5xl text-white leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
          {episodio.nombre}
        </span>
        <span className="text-gray-300 text-xs mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {tieneUrlDirecta ? 'Reproducir' : 'Ver en Pixeldrain'}
        </span>
      </div>

      {/* Badge "Aquí" si es el episodio en progreso */}
      {esProgreso && (
        <div className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider shadow-lg">
          Aquí
        </div>
      )}

      {/* Ícono de play visible en hover */}
      <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <div className="bg-white/20 backdrop-blur-sm rounded-full p-1">
          <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
      </div>
    </button>
  );
}
