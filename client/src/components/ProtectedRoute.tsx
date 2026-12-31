import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

export function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (adminOnly && user?.role !== 'ADMIN') {
    return <main className="p-8"><h1>403 Forbidden</h1><p>Administrator access required.</p><a href="/dashboard">Return to dashboard</a></main>;
  }
  return <>{children}</>;
}
