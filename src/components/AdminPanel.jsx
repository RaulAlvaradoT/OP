import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import Spinner from './Spinner.jsx';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function apiFetch(path, token, opciones = {}) {
  return fetch(path, {
    ...opciones,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...opciones.headers,
    },
  });
}

function Badge({ admin }) {
  return admin ? (
    <span className="inline-block bg-red-700/30 text-red-400 border border-red-700/50 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
      Admin
    </span>
  ) : (
    <span className="inline-block bg-gray-700/30 text-gray-500 border border-gray-700/50 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
      Usuario
    </span>
  );
}

// ─── Fila de arco (editable inline, con reordenación) ────────────────────────
function FilaArco({ arco, arcoExpandido, onToggle, onEliminar, onActualizar, onMoverArriba, onMoverAbajo, portadas = [] }) {
  const [editando,    setEditando]    = useState(false);
  const [editNombre,  setEditNombre]  = useState(arco.nombre);
  const [editPortada, setEditPortada] = useState(arco.portada || '');
  const [guardando,   setGuardando]   = useState(false);

  async function handleGuardar(e) {
    e.preventDefault();
    const trimmed = editNombre.trim();
    if (!trimmed) { setEditando(false); return; }
    const campos = {};
    if (trimmed !== arco.nombre) campos.nuevoNombre = trimmed;
    if (editPortada !== (arco.portada || '')) campos.nuevaPortada = editPortada;
    if (Object.keys(campos).length === 0) { setEditando(false); return; }
    setGuardando(true);
    await onActualizar(arco.nombre, campos);
    setGuardando(false);
    setEditando(false);
  }

  return (
    <div>
      <div className="flex items-center gap-1 px-3 py-2.5 bg-[#111] hover:bg-gray-800/20 transition-colors">
        {/* Botones de reordenación */}
        <div className="flex flex-col shrink-0">
          <button
            type="button"
            onClick={onMoverArriba}
            disabled={!onMoverArriba}
            title="Subir"
            className="p-0.5 text-gray-600 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-colors"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onMoverAbajo}
            disabled={!onMoverAbajo}
            title="Bajar"
            className="p-0.5 text-gray-600 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-colors"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* Toggle expand / inline rename */}
        {editando ? (
          <form onSubmit={handleGuardar} className="flex items-center gap-2 flex-1 min-w-0">
            <input
              type="text"
              value={editNombre}
              onChange={(e) => setEditNombre(e.target.value)}
              maxLength={120}
              autoFocus
              className="bg-[#222] border border-red-600 rounded-lg px-2 py-1 text-white text-sm focus:outline-none flex-1 min-w-0"
            />
            <button
              type="submit"
              disabled={guardando || !editNombre.trim()}
              className="text-xs px-2 py-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg transition-colors shrink-0"
            >
              {guardando ? '…' : 'OK'}
            </button>
            <button
              type="button"
              onClick={() => { setEditando(false); setEditNombre(arco.nombre); setEditPortada(arco.portada || ''); }}
              className="text-xs text-gray-500 hover:text-white transition-colors shrink-0"
            >
              Cancelar
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            className="flex items-center gap-2 text-left flex-1 min-w-0"
          >
            <svg
              className={`w-3.5 h-3.5 text-gray-500 shrink-0 transition-transform ${arcoExpandido ? 'rotate-90' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            {arco.portada && (
              <img src={arco.portada} alt="" className="w-9 h-6 object-cover rounded border border-gray-700 shrink-0" />
            )}
            <span className="text-white font-medium text-sm truncate">{arco.nombre}</span>
            <span className="text-gray-600 text-xs shrink-0">{arco.episodios?.length ?? 0} ep.</span>
          </button>
        )}

        {/* Acciones: editar + eliminar */}
        {!editando && (
          <div className="flex items-center gap-1 shrink-0 ml-1">
            <button
              type="button"
              onClick={() => { setEditNombre(arco.nombre); setEditPortada(arco.portada || ''); setEditando(true); }}
              title="Renombrar"
              className="p-1.5 text-gray-600 hover:text-white border border-transparent hover:border-gray-600 rounded-lg transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onEliminar(arco.nombre)}
              title="Eliminar arco"
              className="p-1.5 text-gray-600 hover:text-red-400 border border-transparent hover:border-red-700 rounded-lg transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        )}
      </div>
      {editando && (
        <div className="px-3 pb-3 bg-[#111]">
          <p className="text-gray-500 text-[10px] uppercase tracking-wider mb-1.5">Portada</p>
          <PortadaSelect portadas={portadas} value={editPortada} onChange={setEditPortada} />
        </div>
      )}
    </div>
  );
}

// ─── Fila de episodio (editable inline) ──────────────────────────────────────
function FilaEpisodio({ ep, epIdx, arcoNombre, totalEps, onEliminar, onGuardar }) {
  const [editando,      setEditando]      = useState(false);
  const [editNombre,    setEditNombre]    = useState(ep.nombre);
  const [editId,        setEditId]        = useState(ep.video_url ? '' : ep.id);
  const [editVideoUrl,  setEditVideoUrl]  = useState(ep.video_url || '');
  const [editTipo,      setEditTipo]      = useState(ep.video_url ? 'url' : 'pixeldrain');
  const [editOrden,     setEditOrden]     = useState(epIdx);
  const [guardando,     setGuardando]     = useState(false);

  function handleEditar() {
    setEditNombre(ep.nombre);
    setEditId(ep.video_url ? '' : ep.id);
    setEditVideoUrl(ep.video_url || '');
    setEditTipo(ep.video_url ? 'url' : 'pixeldrain');
    setEditOrden(epIdx);
    setEditando(true);
  }

  async function handleGuardar(e) {
    e.preventDefault();
    if (!editNombre.trim()) return;
    if (editTipo === 'pixeldrain' && !editId.trim()) return;
    if (editTipo === 'url' && !editVideoUrl.trim()) return;
    setGuardando(true);
    const campos = {};
    if (editNombre.trim() !== ep.nombre) campos.nuevoNombre = editNombre.trim();
    if (editOrden !== epIdx) campos.nuevoOrden = Number(editOrden);
    if (editTipo === 'pixeldrain') {
      if (editId.trim() !== ep.id) campos.nuevoId = editId.trim();
      // Si antes tenía URL externa, borrarla
      if (ep.video_url) campos.nuevaVideoUrl = '';
    } else {
      if (editVideoUrl.trim() !== (ep.video_url || '')) campos.nuevaVideoUrl = editVideoUrl.trim();
    }
    if (Object.keys(campos).length > 0) {
      await onGuardar(arcoNombre, ep.id, campos);
    }
    setGuardando(false);
    setEditando(false);
  }

  if (editando) {
    return (
      <form
        onSubmit={handleGuardar}
        className="flex items-center gap-2 px-4 py-2 bg-gray-800/30 flex-wrap"
      >
        <input
          type="text"
          value={editNombre}
          onChange={(e) => setEditNombre(e.target.value)}
          placeholder="Ep. nº"
          maxLength={80}
          className="bg-[#111] border border-gray-700 rounded-lg px-2 py-1 text-white text-xs focus:outline-none focus:border-red-600 w-16"
          title="Número/nombre del episodio"
        />
        {/* Toggle tipo fuente */}
        <select
          value={editTipo}
          onChange={(e) => setEditTipo(e.target.value)}
          className="bg-[#111] border border-gray-700 rounded-lg px-2 py-1 text-white text-xs focus:outline-none focus:border-red-600"
        >
          <option value="pixeldrain">Pixeldrain</option>
          <option value="url">URL externa</option>
        </select>
        {editTipo === 'pixeldrain' ? (
          <input
            type="text"
            value={editId}
            onChange={(e) => setEditId(e.target.value)}
            placeholder="ID Pixeldrain"
            maxLength={120}
            className="bg-[#111] border border-gray-700 rounded-lg px-2 py-1 text-white text-xs font-mono focus:outline-none focus:border-red-600 w-32"
            title="ID de Pixeldrain"
          />
        ) : (
          <input
            type="url"
            value={editVideoUrl}
            onChange={(e) => setEditVideoUrl(e.target.value)}
            placeholder="https://..."
            maxLength={500}
            className="bg-[#111] border border-gray-700 rounded-lg px-2 py-1 text-white text-xs font-mono focus:outline-none focus:border-red-600 w-48"
            title="URL externa del vídeo"
          />
        )}
        <input
          type="number"
          value={editOrden}
          onChange={(e) => setEditOrden(Number(e.target.value))}
          min={0}
          max={totalEps - 1}
          className="bg-[#111] border border-gray-700 rounded-lg px-2 py-1 text-white text-xs focus:outline-none focus:border-red-600 w-16"
          title="Posición (0 = primero)"
        />
        <button
          type="submit"
          disabled={guardando || !editNombre.trim() || (editTipo === 'pixeldrain' ? !editId.trim() : !editVideoUrl.trim())}
          className="text-xs px-2 py-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg transition-colors"
        >
          {guardando ? '…' : 'OK'}
        </button>
        <button
          type="button"
          onClick={() => setEditando(false)}
          className="text-xs px-2 py-1 text-gray-500 hover:text-white transition-colors"
        >
          Cancelar
        </button>
      </form>
    );
  }

  return (
    <div className="flex items-center justify-between px-8 py-2 hover:bg-gray-800/10 transition-colors group">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-gray-600 text-xs w-5 shrink-0 text-right">{epIdx}</span>
        <span className="text-gray-400 text-xs w-6 shrink-0">#{ep.nombre}</span>
        {ep.video_url ? (
          <>
            <span className="text-[10px] bg-blue-900/40 text-blue-400 border border-blue-700/40 px-1 py-0.5 rounded uppercase tracking-wider shrink-0">ext</span>
            <a
              href={ep.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 text-xs underline underline-offset-2 truncate"
              title={ep.video_url}
            >
              {ep.video_url.length > 40 ? ep.video_url.slice(0, 40) + '…' : ep.video_url}
            </a>
          </>
        ) : (
          <a
            href={`https://pixeldrain.com/u/${ep.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-red-400 hover:text-red-300 font-mono text-xs underline underline-offset-2 truncate"
          >
            {ep.id}
          </a>
        )}
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
        <button
          type="button"
          onClick={handleEditar}
          title="Editar"
          className="p-1 text-gray-500 hover:text-white transition-colors"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => onEliminar(arcoNombre, ep.id)}
          title="Eliminar"
          className="p-1 text-gray-700 hover:text-red-400 transition-colors"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// ─── Selector de portada ──────────────────────────────────────────────
function PortadaSelect({ portadas, value, onChange }) {
  const esPersonalizada = Boolean(value) && !portadas.includes(value);
  const disponibles = portadas.filter(p => p !== value);
  return (
    <div className="space-y-2">
      {/* Portada actualmente seleccionada */}
      {value && !esPersonalizada && (
        <div className="flex items-center gap-3">
          <img src={value} alt="" className="w-24 h-16 object-cover rounded-lg border-2 border-red-500 shrink-0" />
          <div className="space-y-1">
            <p className="text-gray-400 text-xs">{value.split('/').pop()}</p>
            <button
              type="button"
              onClick={() => onChange('')}
              className="text-xs text-red-400 hover:text-red-300 transition-colors"
            >
              Quitar portada
            </button>
          </div>
        </div>
      )}
      {/* Grid de opciones disponibles */}
      {disponibles.length > 0 && (
        <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto bg-[#111] border border-gray-700 rounded-xl p-2">
          {!value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="w-16 h-11 rounded border-2 border-gray-700 flex items-center justify-center text-xs text-gray-500 hover:border-gray-500 shrink-0 transition-colors"
              title="Sin portada"
            >
              ✕
            </button>
          )}
          {disponibles.map(p => (
            <img
              key={p}
              src={p}
              alt={p.split('/').pop()}
              role="button"
              tabIndex={0}
              title={p.split('/').pop()}
              onKeyDown={e => e.key === 'Enter' && onChange(p)}
              onClick={() => onChange(p)}
              className="w-16 h-11 object-cover cursor-pointer rounded border-2 border-gray-700 hover:border-red-500 shrink-0 transition-colors"
            />
          ))}
        </div>
      )}
      {/* URL externa */}
      <input
        type="url"
        value={esPersonalizada ? value : ''}
        onChange={e => onChange(e.target.value)}
        placeholder="O pegar URL externa…"
        maxLength={400}
        className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-red-600 transition-colors w-full"
      />
    </div>
  );
}

// ─── Fila de usuario ─────────────────────────────────────────────────────────
function FilaUsuario({ user, ioActual, onEliminar, onCambiarPass }) {
  const [modal, setModal]         = useState(false);
  const [nuevaPass, setNuevaPass] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg]             = useState('');

  async function handleCambiarPass(e) {
    e.preventDefault();
    if (nuevaPass.length < 4) { setMsg('Mínimo 4 caracteres.'); return; }
    setGuardando(true);
    setMsg('');
    try {
      await onCambiarPass(user.id, nuevaPass);
      setNuevaPass('');
      setModal(false);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setGuardando(false);
    }
  }

  const esActual = user.id === ioActual;

  return (
    <>
      <tr className="border-b border-gray-800/60 hover:bg-gray-800/20 transition-colors">
        {/* Usuario */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-medium">{user.usuario}</span>
            <Badge admin={Number(user.is_admin) === 1} />
            {esActual && (
              <span className="text-[10px] text-gray-600 italic">(tú)</span>
            )}
          </div>
        </td>

        {/* Progreso */}
        <td className="px-4 py-3 text-gray-400 text-sm">
          {user.episodio_id ? (
            <a
              href={`https://pixeldrain.com/u/${user.episodio_id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-red-400 hover:text-red-300 underline underline-offset-2 font-mono text-xs"
            >
              {user.episodio_id}
            </a>
          ) : (
            <span className="text-gray-700">—</span>
          )}
        </td>

        {/* Creado */}
        <td className="px-4 py-3 text-gray-600 text-xs hidden sm:table-cell">
          {user.created_at ? new Date(user.created_at).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
        </td>

        {/* Acciones */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setModal(true)}
              title="Cambiar contraseña"
              className="p-1.5 text-gray-500 hover:text-white border border-gray-700 hover:border-gray-500 rounded-lg transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
            {!esActual && (
              <button
                onClick={() => onEliminar(user.id, user.usuario)}
                title="Eliminar usuario"
                className="p-1.5 text-gray-600 hover:text-red-400 border border-gray-700 hover:border-red-700 rounded-lg transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        </td>
      </tr>

      {/* Modal cambiar contraseña */}
      {modal && (
        <tr>
          <td colSpan={4} className="p-0">
            <div className="bg-gray-900/80 border-b border-gray-800 px-4 py-3">
              <form onSubmit={handleCambiarPass} className="flex items-center gap-2 flex-wrap">
                <span className="text-gray-400 text-sm">Nueva contraseña para <strong className="text-white">{user.usuario}</strong>:</span>
                <input
                  type="password"
                  value={nuevaPass}
                  onChange={(e) => setNuevaPass(e.target.value)}
                  placeholder="Mínimo 4 caracteres"
                  maxLength={100}
                  autoFocus
                  className="bg-[#1a1a1a] border border-gray-700 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:border-red-600 transition-colors w-48"
                />
                <button
                  type="submit"
                  disabled={guardando}
                  className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
                >
                  {guardando ? 'Guardando...' : 'Guardar'}
                </button>
                <button
                  type="button"
                  onClick={() => { setModal(false); setMsg(''); setNuevaPass(''); }}
                  className="text-gray-500 hover:text-white text-xs px-2 py-1.5 transition-colors"
                >
                  Cancelar
                </button>
                {msg && <span className="text-red-400 text-xs">{msg}</span>}
              </form>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Panel principal ──────────────────────────────────────────────────────────
export default function AdminPanel() {
  const { token, isAdmin, logout } = useAuth();
  const navigate                   = useNavigate();

  const [usuarios, setUsuarios]   = useState([]);
  const [cargando, setCargando]   = useState(true);
  const [error, setError]         = useState('');
  const [toast, setToast]         = useState('');

  // Formulario nuevo usuario
  const [nuevoUsuario,  setNuevoUsuario]  = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [nuevoAdmin,    setNuevoAdmin]    = useState(false);
  const [creando,       setCreando]       = useState(false);
  const [errCrear,      setErrCrear]      = useState('');

  // Catálogo
  const [catalogo,          setCatalogo]          = useState([]);
  const [cargandoCat,       setCargandoCat]       = useState(true);
  const [arcoExpandido,     setArcoExpandido]     = useState(null);
  const [arcoSel,           setArcoSel]           = useState('');
  // Nuevo arco
  const [nuevoArcoNombreField, setNuevoArcoNombreField] = useState('');
  const [nuevoArcoPortada,     setNuevoArcoPortada]     = useState('');
  const [creandoArco,          setCreandoArco]          = useState(false);
  const [errArco,              setErrArco]              = useState('');
  // Portadas disponibles
  const [portadas, setPortadas] = useState([]);
  // Nuevo episodio
  const [epNombre,        setEpNombre]        = useState('');
  const [epId,            setEpId]            = useState('');
  const [epVideoUrl,      setEpVideoUrl]      = useState('');
  const [epTipoFuente,    setEpTipoFuente]    = useState('pixeldrain'); // 'pixeldrain' | 'url'
  const [addingEp,        setAddingEp]        = useState(false);
  const [errCatalogo,     setErrCatalogo]     = useState('');

  // Parsear user_id del token para marcar la fila propia
  let ioActual = null;
  try { ioActual = JSON.parse(atob(token.split('.')[1])).user_id; } catch {}

  // ── Cargar usuarios ──────────────────────────────────────────────────────
  const cargarUsuarios = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const res = await apiFetch('/api/admin/usuarios', token);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setUsuarios(data.usuarios || []);
    } catch (e) {
      setError('No se pudieron cargar los usuarios: ' + e.message);
    } finally {
      setCargando(false);
    }
  }, [token]);

  const cargarCatalogo = useCallback(async () => {
    setCargandoCat(true);
    try {
      const res = await fetch('/api/catalogo');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const arr = Array.isArray(data) ? data : [];
      setCatalogo(arr);
      // Mantener la selección si el arco aún existe; si no, usar el primero
      setArcoSel((prev) =>
        arr.some((a) => a.nombre === prev) ? prev : (arr[0]?.nombre || '')
      );
    } catch (e) {
      mostrarToast('Error al cargar catálogo: ' + e.message);
    } finally {
      setCargandoCat(false);
    }
  }, []);

  const cargarPortadas = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/portadas', token);
      if (!res.ok) return;
      const data = await res.json();
      setPortadas(data.portadas || []);
    } catch { /* silently ignore */ }
  }, [token]);

  useEffect(() => {
    if (!isAdmin) { navigate('/home', { replace: true }); return; }
    cargarUsuarios();
    cargarCatalogo();
    cargarPortadas();
  }, [isAdmin, cargarUsuarios, cargarCatalogo, cargarPortadas, navigate]);

  // ── Mostrar toast efímero ────────────────────────────────────────────────
  function mostrarToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  // ── Crear usuario ────────────────────────────────────────────────────────
  async function handleCrear(e) {
    e.preventDefault();
    setErrCrear('');
    if (!nuevoUsuario.trim() || !nuevaPassword) return;

    setCreando(true);
    try {
      const res = await apiFetch('/api/admin/usuarios', token, {
        method: 'POST',
        body: JSON.stringify({
          usuario:  nuevoUsuario.trim(),
          password: nuevaPassword,
          is_admin: nuevoAdmin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al crear usuario');

      mostrarToast(`Usuario "${nuevoUsuario.trim()}" creado.`);
      setNuevoUsuario('');
      setNuevaPassword('');
      setNuevoAdmin(false);
      cargarUsuarios();
    } catch (err) {
      setErrCrear(err.message);
    } finally {
      setCreando(false);
    }
  }

  // ── Cambiar contraseña ───────────────────────────────────────────────────
  async function handleCambiarPass(id, password) {
    const res = await apiFetch(`/api/admin/usuarios/${id}/password`, token, {
      method: 'PATCH',
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error');
    mostrarToast('Contraseña actualizada.');
  }

  // ── Eliminar usuario ─────────────────────────────────────────────────────
  async function handleEliminar(id, nombre) {
    if (!confirm(`¿Eliminar al usuario "${nombre}"? Esta acción no se puede deshacer.`)) return;
    try {
      const res = await apiFetch(`/api/admin/usuarios/${id}`, token, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      mostrarToast(`Usuario "${nombre}" eliminado.`);
      cargarUsuarios();
    } catch (err) {
      mostrarToast('Error: ' + err.message);
    }
  }

  // ── Añadir episodio al catálogo ──────────────────────────────────────────
  async function handleAñadirEpisodio(e) {
    e.preventDefault();
    setErrCatalogo('');
    const arcoFinal = arcoSel === '__nuevo__' ? nuevoArcoNombre.trim() : arcoSel;
    if (!arcoFinal || !epNombre.trim()) return;
    if (epTipoFuente === 'pixeldrain' && !epId.trim()) return;
    if (epTipoFuente === 'url' && !epVideoUrl.trim()) return;

    setAddingEp(true);
    try {
      const body = { arco: arcoFinal, nombre: epNombre.trim() };
      if (epTipoFuente === 'pixeldrain') {
        body.id = epId.trim();
      } else {
        body.video_url = epVideoUrl.trim();
      }
      const res = await apiFetch('/api/admin/catalogo/episodio', token, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      mostrarToast(`Episodio "${epNombre.trim()}" añadido al arco "${arcoFinal}".`);
      setEpNombre('');
      setEpId('');
      setEpVideoUrl('');
      setNuevoArcoNombre('');
      cargarCatalogo();
    } catch (err) {
      setErrCatalogo(err.message);
    } finally {
      setAddingEp(false);
    }
  }

  // ── Eliminar episodio del catálogo ───────────────────────────────────────
  async function handleEliminarEpisodio(arcoNombre, epPixelId) {
    if (!confirm(`¿Eliminar el episodio "${epPixelId}" del arco "${arcoNombre}"?`)) return;
    try {
      const res = await apiFetch('/api/admin/catalogo/episodio', token, {
        method: 'DELETE',
        body: JSON.stringify({ arco: arcoNombre, id: epPixelId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      mostrarToast('Episodio eliminado.');
      cargarCatalogo();
    } catch (err) {
      mostrarToast('Error: ' + err.message);
    }
  }

  // ── Guardar edición de episodio ───────────────────────────────────────────
  async function handleGuardarEpisodio(arcoNombre, idOriginal, campos) {
    try {
      const res = await apiFetch('/api/admin/catalogo/episodio', token, {
        method: 'PATCH',
        body: JSON.stringify({ arco: arcoNombre, id: idOriginal, ...campos }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      mostrarToast('Episodio actualizado.');
      cargarCatalogo();
    } catch (err) {
      mostrarToast('Error: ' + err.message);
    }
  }

  // ── Crear arco ───────────────────────────────────────────────────────────
  async function handleCrearArco(e) {
    e.preventDefault();
    const nombre = nuevoArcoNombreField.trim();
    if (!nombre) return;
    setCreandoArco(true);
    setErrArco('');
    try {
      const res = await apiFetch('/api/admin/catalogo/arco', token, {
        method: 'POST',
        body: JSON.stringify({ nombre, portada: nuevoArcoPortada.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      mostrarToast(`Arco "${nombre}" creado.`);
      setNuevoArcoNombreField('');
      setNuevoArcoPortada('');
      cargarCatalogo();
    } catch (err) {
      setErrArco(err.message);
    } finally {
      setCreandoArco(false);
    }
  }

  // ── Renombrar arco ───────────────────────────────────────────────────────
  // ── Actualizar arco (renombrar y/o cambiar portada) ──────────────────────
  async function handleActualizarArco(arcoNombre, campos) {
    // campos: { nuevoNombre?, nuevaPortada? }
    try {
      const res = await apiFetch('/api/admin/catalogo/arco', token, {
        method: 'PATCH',
        body: JSON.stringify({ arco: arcoNombre, ...campos }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      const msg = campos.nuevoNombre && campos.nuevaPortada
        ? 'Arco actualizado.'
        : campos.nuevoNombre ? 'Arco renombrado.' : 'Portada actualizada.';
      mostrarToast(msg);
      if (campos.nuevoNombre && arcoExpandido === arcoNombre) setArcoExpandido(campos.nuevoNombre);
      cargarCatalogo();
    } catch (err) {
      mostrarToast('Error: ' + err.message);
    }
  }

  // ── Reordenar arcos (intercambio) ────────────────────────────────────────
  async function handleReordenarArco(arcoNombre, intercambiarCon) {
    try {
      const res = await apiFetch('/api/admin/catalogo/arco', token, {
        method: 'PATCH',
        body: JSON.stringify({ arco: arcoNombre, intercambiarCon }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      cargarCatalogo();
    } catch (err) {
      mostrarToast('Error: ' + err.message);
    }
  }

  // ── Eliminar arco del catálogo ────────────────────────────────────────────
  async function handleEliminarArco(arcoNombre) {
    if (!confirm(`¿Eliminar el arco "${arcoNombre}" y todos sus episodios? Esta acción no se puede deshacer.`)) return;
    try {
      const res = await apiFetch('/api/admin/catalogo/arco', token, {
        method: 'DELETE',
        body: JSON.stringify({ arco: arcoNombre }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      mostrarToast(`Arco "${arcoNombre}" eliminado.`);
      if (arcoExpandido === arcoNombre) setArcoExpandido(null);
      cargarCatalogo();
    } catch (err) {
      mostrarToast('Error: ' + err.message);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0f0f0f]">
      {/* ── Navbar mínimo ── */}
      <nav className="sticky top-0 z-50 bg-[#0f0f0f]/90 backdrop-blur-md border-b border-gray-800/60 px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/home')}
            className="text-gray-500 hover:text-white transition-colors"
            title="Volver al catálogo"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="font-bangers text-3xl sm:text-4xl text-red-600 tracking-widest leading-none select-none">
            One Pace
          </h1>
          <span className="hidden sm:inline text-gray-600 text-xs border border-gray-700 px-2 py-0.5 rounded-md uppercase tracking-wider">
            Panel Admin
          </span>
        </div>
        <button
          onClick={() => { logout(); navigate('/'); }}
          className="text-gray-400 hover:text-red-400 border border-gray-700 hover:border-red-700 text-xs font-medium px-3 py-2 rounded-lg transition-colors"
        >
          Cerrar sesión
        </button>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* ── Crear usuario ── */}
        <section className="bg-[#1a1a1a] border border-gray-700/60 rounded-2xl p-5">
          <h2 className="font-bangers text-2xl text-white tracking-wide mb-4">
            Nuevo usuario
          </h2>
          <form onSubmit={handleCrear} className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-gray-500 text-xs mb-1">Usuario</label>
              <input
                type="text"
                value={nuevoUsuario}
                onChange={(e) => setNuevoUsuario(e.target.value)}
                placeholder="nombre"
                maxLength={50}
                autoComplete="off"
                className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-red-600 transition-colors w-36"
              />
            </div>
            <div>
              <label className="block text-gray-500 text-xs mb-1">Contraseña</label>
              <input
                type="password"
                value={nuevaPassword}
                onChange={(e) => setNuevaPassword(e.target.value)}
                placeholder="mín. 4 chars"
                maxLength={100}
                className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-red-600 transition-colors w-36"
              />
            </div>
            <label className="flex items-center gap-2 pb-2.5 text-gray-400 text-sm select-none">
              <input
                type="checkbox"
                checked={nuevoAdmin}
                onChange={(e) => setNuevoAdmin(e.target.checked)}
                className="accent-red-600 w-4 h-4"
              />
              Admin
            </label>
            <button
              type="submit"
              disabled={creando || !nuevoUsuario.trim() || !nuevaPassword}
              className="bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
            >
              {creando ? 'Creando...' : 'Crear'}
            </button>
            {errCrear && <p className="text-red-400 text-sm w-full">{errCrear}</p>}
          </form>
        </section>

        {/* ── Lista de usuarios ── */}
        <section className="bg-[#1a1a1a] border border-gray-700/60 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-800/60 flex items-center justify-between">
            <h2 className="font-bangers text-2xl text-white tracking-wide">
              Usuarios
              {!cargando && (
                <span className="ml-2 text-gray-600 text-lg font-normal">({usuarios.length})</span>
              )}
            </h2>
            <button
              onClick={cargarUsuarios}
              disabled={cargando}
              className="text-gray-500 hover:text-white transition-colors disabled:opacity-30"
              title="Recargar"
            >
              <svg className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>

          {cargando ? (
            <Spinner texto="Cargando usuarios..." />
          ) : error ? (
            <p className="text-red-400 text-sm px-5 py-8 text-center">{error}</p>
          ) : usuarios.length === 0 ? (
            <p className="text-gray-600 text-sm px-5 py-8 text-center">No hay usuarios.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800/60">
                    <th className="text-left px-4 py-2.5 text-gray-500 font-medium text-xs uppercase tracking-wider">Usuario</th>
                    <th className="text-left px-4 py-2.5 text-gray-500 font-medium text-xs uppercase tracking-wider">Progreso</th>
                    <th className="text-left px-4 py-2.5 text-gray-500 font-medium text-xs uppercase tracking-wider hidden sm:table-cell">Creado</th>
                    <th className="px-4 py-2.5 text-gray-500 font-medium text-xs uppercase tracking-wider text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((u) => (
                    <FilaUsuario
                      key={u.id}
                      user={u}
                      ioActual={ioActual}
                      onEliminar={handleEliminar}
                      onCambiarPass={handleCambiarPass}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ── Catálogo ── */}
        <section className="bg-[#1a1a1a] border border-gray-700/60 rounded-2xl p-5 space-y-5">
          <h2 className="font-bangers text-2xl text-white tracking-wide">Catálogo</h2>

          {/* Formulario nuevo arco */}
          <form onSubmit={handleCrearArco} className="space-y-3">
            <p className="text-gray-500 text-xs uppercase tracking-wider">Nuevo arco</p>
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-gray-500 text-xs mb-1">Nombre del arco</label>
                <input
                  type="text"
                  value={nuevoArcoNombreField}
                  onChange={(e) => setNuevoArcoNombreField(e.target.value)}
                  placeholder="Ej: Dressrosa"
                  maxLength={120}
                  className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-red-600 transition-colors w-44"
                />
              </div>
              <div>
                <label className="block text-gray-500 text-xs mb-1">Portada (opcional)</label>
                <PortadaSelect
                  portadas={portadas}
                  value={nuevoArcoPortada}
                  onChange={setNuevoArcoPortada}
                />
              </div>
              <button
                type="submit"
                disabled={creandoArco || !nuevoArcoNombreField.trim()}
                className="bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
              >
                {creandoArco ? 'Creando…' : 'Crear arco'}
              </button>
            </div>
            {errArco && <p className="text-red-400 text-sm">{errArco}</p>}
          </form>

          {/* Formulario añadir episodio */}
          <form onSubmit={handleAñadirEpisodio} className="space-y-3">
            <p className="text-gray-500 text-xs uppercase tracking-wider">Añadir episodio</p>
            <div className="flex flex-wrap gap-3 items-end">
              {/* Selector de arco */}
              <div>
                <label className="block text-gray-500 text-xs mb-1">Arco</label>
                <select
                  value={arcoSel}
                  onChange={(e) => setArcoSel(e.target.value)}
                  className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-red-600 transition-colors w-44"
                >
                  {catalogo.length === 0 && <option value="">Sin arcos aún</option>}
                  {catalogo.map((a) => (
                    <option key={a.nombre} value={a.nombre}>{a.nombre}</option>
                  ))}
                </select>
              </div>

              {/* Número / nombre del episodio */}
              <div>
                <label className="block text-gray-500 text-xs mb-1">Episodio nº</label>
                <input
                  type="text"
                  value={epNombre}
                  onChange={(e) => setEpNombre(e.target.value)}
                  placeholder="Ej: 23"
                  maxLength={80}
                  className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-red-600 transition-colors w-24"
                />
              </div>

              {/* Tipo de fuente y campo correspondiente */}
              <div>
                <label className="block text-gray-500 text-xs mb-1">Fuente</label>
                <select
                  value={epTipoFuente}
                  onChange={(e) => { setEpTipoFuente(e.target.value); setEpId(''); setEpVideoUrl(''); }}
                  className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-red-600 transition-colors w-36"
                >
                  <option value="pixeldrain">Pixeldrain ID</option>
                  <option value="url">URL externa</option>
                </select>
              </div>

              {epTipoFuente === 'pixeldrain' ? (
                <div>
                  <label className="block text-gray-500 text-xs mb-1">ID Pixeldrain</label>
                  <input
                    type="text"
                    value={epId}
                    onChange={(e) => setEpId(e.target.value)}
                    placeholder="Ej: aB3cD4eF"
                    maxLength={120}
                    className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-red-600 transition-colors w-36"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-gray-500 text-xs mb-1">URL externa</label>
                  <input
                    type="url"
                    value={epVideoUrl}
                    onChange={(e) => setEpVideoUrl(e.target.value)}
                    placeholder="https://..."
                    maxLength={500}
                    className="bg-[#111] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-red-600 transition-colors w-64"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={addingEp || !epNombre.trim() || (epTipoFuente === 'pixeldrain' ? !epId.trim() : !epVideoUrl.trim()) || !arcoSel}
                className="bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
              >
                {addingEp ? 'Guardando…' : 'Añadir episodio'}
              </button>
            </div>
            {errCatalogo && <p className="text-red-400 text-sm">{errCatalogo}</p>}
          </form>

          {/* Lista de arcos y episodios */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-gray-500 text-xs uppercase tracking-wider">
                Arcos ({cargandoCat ? '…' : catalogo.length})
              </p>
              <button
                onClick={cargarCatalogo}
                disabled={cargandoCat}
                className="text-gray-500 hover:text-white transition-colors disabled:opacity-30"
                title="Recargar catálogo"
              >
                <svg className={`w-4 h-4 ${cargandoCat ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>

            {cargandoCat ? (
              <Spinner texto="Cargando catálogo..." />
            ) : catalogo.length === 0 ? (
              <p className="text-gray-600 text-sm py-4 text-center">No hay arcos en el catálogo.</p>
            ) : (
              <div className="divide-y divide-gray-800/60 border border-gray-800/60 rounded-xl overflow-hidden">
                {catalogo.map((arco, idx) => (
                  <div key={arco.nombre}>
                    <FilaArco
                      arco={arco}
                      arcoExpandido={arcoExpandido === arco.nombre}
                      onToggle={() => setArcoExpandido(arcoExpandido === arco.nombre ? null : arco.nombre)}
                      onEliminar={handleEliminarArco}
                      onActualizar={handleActualizarArco}
                      portadas={portadas}
                      onMoverArriba={idx > 0 ? () => handleReordenarArco(arco.nombre, catalogo[idx - 1].nombre) : null}
                      onMoverAbajo={idx < catalogo.length - 1 ? () => handleReordenarArco(arco.nombre, catalogo[idx + 1].nombre) : null}
                    />

                    {/* Lista de episodios (expandible) */}
                    {arcoExpandido === arco.nombre && (
                      <div className="bg-[#0f0f0f] divide-y divide-gray-800/40">
                        {!arco.episodios || arco.episodios.length === 0 ? (
                          <p className="text-gray-700 text-xs px-8 py-3">Sin episodios.</p>
                        ) : (
                          arco.episodios.map((ep, epIdx) => (
                            <FilaEpisodio
                              key={ep.id}
                              ep={ep}
                              epIdx={epIdx}
                              arcoNombre={arco.nombre}
                              totalEps={arco.episodios.length}
                              onEliminar={handleEliminarEpisodio}
                              onGuardar={handleGuardarEpisodio}
                            />
                          ))
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* ── Toast de confirmación ── */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 border border-gray-600 text-white text-sm px-5 py-3 rounded-xl shadow-2xl z-50 animate-slide-down">
          {toast}
        </div>
      )}
    </div>
  );
}
