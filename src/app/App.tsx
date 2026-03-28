import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Expenses from './pages/Expenses';
import Contractors from './pages/Contractors';
import Payments from './pages/Payments';
import Reports from './pages/Reports';
import Estimator from './pages/Estimator';
import AIModels from './pages/AIModels';
import AdminUsers from './pages/AdminUsers';
import Login from './pages/Login';
import Register from './pages/Register';
import { AuthUser } from './types/auth';

const routerBasename =
  ((import.meta.env.VITE_APP_BASENAME as string | undefined) ?? '/').replace(/\/$/, '') || '/';

interface SessionResponse {
  authenticated: boolean;
  user?: AuthUser;
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const response = await fetch('/api/auth/session/', {
          method: 'GET',
          credentials: 'include',
        });
        const data = (await response.json()) as SessionResponse;
        if (data.authenticated && data.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        setLoadingSession(false);
      }
    };

    fetchSession();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout/', {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      setUser(null);
    }
  };

  if (loadingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-sm text-gray-600">Checking session...</div>
      </div>
    );
  }

  return (
    <BrowserRouter basename={routerBasename === '/' ? undefined : routerBasename}>
      {user ? (
        <Layout user={user} onLogout={handleLogout}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route
              path="/admin-users"
              element={
                user.is_superuser || user.is_staff || user.role === 'admin'
                  ? <AdminUsers />
                  : <Navigate to="/" replace />
              }
            />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/contractors" element={<Contractors />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/estimator" element={<Estimator />} />
            <Route path="/ai-models" element={<AIModels />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/register" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      ) : (
        <Routes>
          <Route path="/" element={<Login onLoginSuccess={setUser} />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </BrowserRouter>
  );
}
