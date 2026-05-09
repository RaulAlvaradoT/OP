/**
 * Spinner.jsx – Indicador de carga reutilizable
 *
 * Props:
 *   texto     {string}  – Texto descriptivo debajo del spinner
 *   fullScreen {boolean} – Si true, ocupa toda la pantalla
 */
export default function Spinner({ texto = 'Cargando...', fullScreen = false }) {
  const contenido = (
    <>
      <div
        className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin"
        role="status"
        aria-label={texto}
      />
      {texto && (
        <p className="mt-4 text-gray-400 text-sm tracking-wide">{texto}</p>
      )}
    </>
  );

  if (fullScreen) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#0f0f0f]">
        {contenido}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-20">
      {contenido}
    </div>
  );
}
