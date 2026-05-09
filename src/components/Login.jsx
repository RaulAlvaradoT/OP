import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Login() {
  const { token, verificando, login } = useAuth();
  const navigate = useNavigate();

  const [usuario, setUsuario]   = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError]       = useState('');

  useEffect(() => {
    if (!verificando && token) {
      navigate('/home', { replace: true });
    }
  }, [token, verificando, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    const u = usuario.trim();
    const p = password;
    if (!u || !p) return;

    setCargando(true);
    setError('');

    try {
      const res = await fetch('/api/verificar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: u, password: p }),
      });

      if (!res.ok) throw new Error(`Error del servidor (${res.status})`);

      const data = await res.json();

      if (data.valido) {
        login(data.token);
        navigate('/home', { replace: true });
      } else {
        setError('Usuario o contraseña incorrectos.');
      }
    } catch (err) {
      if (err.name === 'TypeError') {
        setError('No se pudo conectar al servidor. Verifica tu conexión.');
      } else {
        setError(err.message || 'Error inesperado. Inténtalo más tarde.');
      }
    } finally {
      setCargando(false);
    }
  }

  if (verificando) return null;

  return (
    <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center px-4">
      <div className="mb-10 text-center select-none">
        <h1 className="font-bangers text-8xl sm:text-[10rem] text-red-600 tracking-widest leading-none">
          One Pace
        </h1>
        <p className="text-gray-500 text-xs tracking-[0.3em] uppercase mt-2">
          One Piece · Sin relleno
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-3" noValidate>
        <div>
          <label htmlFor="usuario" className="block text-gray-400 text-sm font-medium mb-1.5">
            Usuario
          </label>
          <input
            id="usuario"
            type="text"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            placeholder="Tu usuario"
            autoComplete="username"
            autoFocus
            spellCheck={false}
            maxLength={50}
            className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-4 py-3.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-red-600 transition-colors duration-200"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-gray-400 text-sm font-medium mb-1.5">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Tu contraseña"
            autoComplete="current-password"
            maxLength={100}
            className="w-full bg-[#1a1a1a] border border-gray-700 rounded-xl px-4 py-3.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-red-600 transition-colors duration-200"
          />
        </div>

        {error && (
          <div role="alert" className="text-red-400 text-sm bg-red-950/40 border border-red-800/60 rounded-xl px-4 py-3 leading-relaxed">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={cargando || !usuario.trim() || !password}
          className="w-full bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:bg-red-900 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition-colors duration-200 flex items-center justify-center gap-2 text-sm tracking-wide mt-1"
        >
          {cargando ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Verificando...
            </>
          ) : (
            'Entrar'
          )}
        </button>
      </form>
    </div>
  );
}
