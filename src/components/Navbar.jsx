import { useAuth } from '../contexts/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

export default function Navbar({ onCast }) {
  const { logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <nav className="sticky top-0 z-50 bg-[#0f0f0f]/90 backdrop-blur-md border-b border-gray-800/60 px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
      <h1 className="font-bangers text-4xl sm:text-5xl text-red-600 tracking-widest leading-none select-none">
        One Pace
      </h1>
      <div className="flex items-center gap-2">
        {onCast && (
          <button onClick={onCast} title="Chromecast" aria-label="Transmitir a TV" className="p-2 text-gray-500 hover:text-white border border-transparent hover:border-gray-700 rounded-lg transition-colors duration-200">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M1 18v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm18-7H5c-1.1 0-2 .9-2 2v3h2v-3h14v14h-5v2h5c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zM1 10v2c4.97 0 9 4.03 9 9h2c0-6.08-4.93-11-11-11z" />
            </svg>
          </button>
        )}
        {isAdmin && (
          <button onClick={() => navigate('/admin')} title="Panel de administracion" className="flex items-center gap-1.5 text-gray-400 hover:text-red-400 border border-gray-700 hover:border-red-700 text-xs font-medium px-3 py-2 rounded-lg transition-colors duration-200">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            <span className="hidden sm:inline">Admin</span>
          </button>
        )}
        <button onClick={handleLogout} className="text-gray-400 hover:text-red-400 border border-gray-700 hover:border-red-700 text-xs font-medium px-3 py-2 rounded-lg transition-colors duration-200">
          Cerrar sesion
        </button>
      </div>
    </nav>
  );
}
