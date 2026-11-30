import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, Pencil, Plus, Power, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Pagination from '../../components/ui/Pagination';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Input, Select } from '../../components/ui/FormField';
import UserFormModal from './UserFormModal';
import ResetPasswordModal from './ResetPasswordModal';
import userService from '../../services/userService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import { ROLES } from '../../utils/constants';
import { formatDate, initials } from '../../utils/format';

const ROLE_COLORS = {
  super_admin: 'purple',
  company_admin: 'blue',
  fleet_manager: 'blue',
  dispatcher: 'yellow',
  driver: 'green',
  accountant: 'gray',
  maintenance_staff: 'gray',
};

export default function UsersPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const canDelete = hasPermission('users.delete');
  const isSuperAdmin = currentUser.role === ROLES.SUPER_ADMIN;

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [roles, setRoles] = useState([]);

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const [formUser, setFormUser] = useState(undefined); // undefined = closed, null = create, object = edit
  const [resetUser, setResetUser] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await userService.list({ page, limit: 10, search: debouncedSearch, role, status });
      setRows(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load users'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, role, status]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    userService.roles().then(setRoles).catch(() => setRoles([]));
  }, []);

  // Reset to page 1 when filters change.
  useEffect(() => setPage(1), [debouncedSearch, role, status]);

  // Company Admins cannot assign the Super Admin role; deactivated roles cannot be assigned.
  const assignableRoles = useMemo(
    () => roles.filter((r) => (isSuperAdmin || r.value !== ROLES.SUPER_ADMIN) && r.isActive !== false),
    [roles, isSuperAdmin],
  );

  const canManage = (row) => isSuperAdmin || row.role !== ROLES.SUPER_ADMIN;

  const confirmStatusChange = async () => {
    setStatusLoading(true);
    try {
      const res = await userService.setStatus(statusTarget._id, !statusTarget.isActive);
      toast.success(res.message);
      setStatusTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setStatusLoading(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteLoading(true);
    try {
      const res = await userService.remove(deleteTarget._id);
      toast.success(res.message);
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/25 bg-gradient-to-br from-accent/20 to-accent-2/20 text-xs font-semibold text-sky-200">
            {initials(row.name)}
          </div>
          <div>
            <p className="font-medium text-ink">
              {row.name}
              {row._id === currentUser._id && <span className="ml-1.5 text-xs font-normal text-faint">(you)</span>}
            </p>
            <p className="text-xs text-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone', render: (row) => row.phone || '—' },
    { key: 'role', header: 'Role', render: (row) => <Badge color={ROLE_COLORS[row.role] || 'indigo'}>{row.roleName || row.role}</Badge> },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => <Badge color={row.isActive ? 'green' : 'red'}>{row.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    { key: 'lastLoginAt', header: 'Last login', render: (row) => formatDate(row.lastLoginAt, true) },
    { key: 'createdAt', header: 'Created', render: (row) => formatDate(row.createdAt) },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) =>
        canManage(row) ? (
          <div className="flex justify-end gap-1">
            <IconButton title="Edit" onClick={() => setFormUser(row)} icon={Pencil} />
            <IconButton title="Reset password" onClick={() => setResetUser(row)} icon={KeyRound} />
            {row._id !== currentUser._id && (
              <IconButton
                title={row.isActive ? 'Deactivate' : 'Activate'}
                onClick={() => setStatusTarget(row)}
                icon={Power}
                className={row.isActive ? 'text-red-300 hover:bg-red-400/10' : 'text-green-300 hover:bg-green-400/10'}
              />
            )}
            {canDelete && row._id !== currentUser._id && (
              <IconButton title="Delete" onClick={() => setDeleteTarget(row)} icon={Trash2} className="text-red-300 hover:bg-red-400/10" />
            )}
          </div>
        ) : (
          <span className="text-xs text-faint">Restricted</span>
        ),
    },
  ];

  return (
    <>
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Administration"
          title="User Management"
          subtitle="Create users, assign roles and control account access."
          actions={
            <Button icon={Plus} onClick={() => setFormUser(null)}>
              Add user
            </Button>
          }
        />
      </ShardPanel>

      <ShardPanel index={1} delay={0.15} cols={4} rows={3}>
        <div className="glass-panel edge-light">
          <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="group relative sm:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-faint transition-colors duration-200 group-focus-within:text-accent" />
              <Input placeholder="Search by name, email or phone..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select placeholder="All roles" options={roles} value={role} onChange={(e) => setRole(e.target.value)} />
            <Select
              placeholder="All statuses"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
          </div>

          <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={loadUsers} emptyMessage="No users match your filters" />
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      </ShardPanel>

      <UserFormModal
        open={formUser !== undefined}
        user={formUser}
        roleOptions={
          formUser && !assignableRoles.some((r) => r.value === formUser.role)
            ? [...assignableRoles, ...roles.filter((r) => r.value === formUser.role)]
            : assignableRoles
        }
        onClose={() => setFormUser(undefined)}
        onSaved={loadUsers}
      />
      <ResetPasswordModal open={!!resetUser} user={resetUser} onClose={() => setResetUser(null)} />
      <ConfirmDialog
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        onConfirm={confirmStatusChange}
        loading={statusLoading}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        title={statusTarget?.isActive ? 'Deactivate user' : 'Activate user'}
        confirmText={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        message={
          statusTarget?.isActive
            ? `${statusTarget?.name} will be signed out and will not be able to log in until reactivated.`
            : `${statusTarget?.name} will be able to log in again.`
        }
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        variant="danger"
        title="Delete user"
        confirmText="Delete"
        message={`Permanently delete ${deleteTarget?.name}? This cannot be undone. Users with a driver profile or any trip, expense or maintenance history cannot be deleted – deactivate them instead.`}
      />
    </>
  );
}

function IconButton({ icon: Icon, title, onClick, className = 'text-muted hover:bg-white/[0.06] hover:text-accent' }) {
  return (
    <button type="button" title={title} aria-label={title} onClick={onClick} className={`rounded-xl p-2 transition-colors ${className}`}>
      <Icon className="h-4 w-4" />
    </button>
  );
}
