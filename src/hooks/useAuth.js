import { useSelector } from 'react-redux';

export default function useAuth() {
  const { user, status } = useSelector((state) => state.auth);
  
  const hasPermission = (...keys) => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    const permissions = user.permissions || [];
    return keys.some((k) => permissions.includes(k));
  };

  const hasAllPermissions = (...keys) => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    const permissions = user.permissions || [];
    return keys.every((k) => permissions.includes(k));
  };

  return {
    user,
    isAuthenticated: status === 'authenticated',
    hasPermission,
    hasAllPermissions,
  };
}
