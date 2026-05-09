import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import Login from './components/Login.jsx';
import Home from './components/Home.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import Spinner from './components/Spinner.jsx';

function RutaProtegida({ children }) {
  const { token, verificando } = useAuth();
  if (verificando) return <Spinner fullScreen texto="Verificando sesión..." />;
  if (!token) return <Navigate to="/" replace />;
  return children;
}

function RutaAdmin({ children }) {
  const { token, verificando, isAdmin } = useAuth();
  if (verificando) return <Spinner fullScreen texto="Verificando sesión..." />;
  if (!token) return <Navigate to="/" replace />;
  if (!isAdmin) return <Navigate to="/home" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route
          path="/home"
          element={<RutaProtegida><Home /></RutaProtegida>}
        />

        <Route
          path="/admin"
          element={<RutaAdmin><AdminPanel /></RutaAdmin>}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
