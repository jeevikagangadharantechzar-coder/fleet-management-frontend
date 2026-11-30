import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

// Pages like /login: logged-in users are sent to the dashboard.
export default function PublicRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
