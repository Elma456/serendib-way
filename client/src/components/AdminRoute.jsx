import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Offline from './Offline';

export default function AdminRoute() {
  const { isAuthenticated, isAdmin, loading, offline } = useAuth();

  if (loading) return null;
  if (!isAuthenticated && offline) return <Offline />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
