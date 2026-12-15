import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Offline from './Offline';

export default function ProtectedRoute() {
  const { isAuthenticated, loading, offline } = useAuth();
  const location = useLocation();

  if (loading) return null;
  if (!isAuthenticated && offline) return <Offline />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}
