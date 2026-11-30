import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

// Requires login; optionally requires at least one of `permissions`.
// The backend enforces the same rules – this only controls client navigation.
export default function ProtectedRoute({ permissions }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Super admin always passes
  if (user?.role === 'super_admin') {
    return <Outlet />;
  }

  if (permissions && permissions.length > 0) {
    const userPermissions = user.permissions || [];
    const hasAny = permissions.some((p) => userPermissions.includes(p));
    if (!hasAny) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <Outlet />;
}
