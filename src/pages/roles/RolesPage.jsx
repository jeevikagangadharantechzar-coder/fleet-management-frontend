import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { KeyRound, Lock, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import RoleFormModal from './RoleFormModal';
import PermissionsModal from './PermissionsModal';
import roleService from '../../services/roleService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import { refreshSession } from '../../features/auth/authSlice';

// Role Management: create roles and grant each one its permissions.
export default function RolesPage() {
  const dispatch = useDispatch();
  const { user, hasPermission } = useAuth();
  const canCreate = hasPermission('roles.create');
  const canEdit = hasPermission('roles.edit');
  const canDelete = hasPermission('roles.delete');
  const canToggle = hasPermission('roles.status');

  const [roles, setRoles] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formRole, setFormRole] = useState(undefined); // undefined closed · null create · object edit
  const [permRole, setPermRole] = useState(null);
  const [deleteRole, setDeleteRole] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [statusRole, setStatusRole] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [r, c] = await Promise.all([roleService.list(), roleService.permissions()]);
      setRoles(r);
      setCatalog(c);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load roles'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const total = catalog.reduce((s, m) => s + m.permissions.length, 0);

  const afterSave = (saved, openPermissions = false) => {
    load();
    // If the admin changed their own role, refresh what they can see right away
    if (saved?.key === user.role) dispatch(refreshSession());
    if (openPermissions && saved) setPermRole({ ...saved, permissions: saved.permissions || [] });
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const res = await roleService.remove(deleteRole._id);
      toast.success(res.message);
      setDeleteRole(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const confirmStatus = async () => {
    setTogglingStatus(true);
    try {
      const res = await roleService.setStatus(statusRole._id, !statusRole.isActive);
      toast.success(res.message);
      setStatusRole(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTogglingStatus(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Role',
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-gradient-to-br from-accent/15 to-accent-2/15 text-sky-200">
            <KeyRound className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="font-medium text-ink">
              {r.name}
              {r.key === user.role && <span className="ml-1.5 text-xs font-normal text-faint">(your role)</span>}
            </p>
            <p className="max-w-xs truncate text-xs text-muted">{r.description || '—'}</p>
          </div>
        </div>
      ),
    },
    { key: 'type', header: 'Type', render: (r) => <Badge color={r.isSystem ? 'blue' : 'purple'}>{r.isSystem ? 'Built-in' : 'Custom'}</Badge> },
    {
      key: 'permissions',
      header: 'Permissions',
      render: (r) =>
        r.key === 'super_admin' ? (
          <Badge color="green">All permissions</Badge>
        ) : r.permissions.length ? (
          <span className="text-sm text-ink">
            {r.permissions.length} <span className="text-faint">/ {total}</span>
          </span>
        ) : (
          <Badge color="yellow" dot>
            None granted
          </Badge>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => {
        const active = r.isActive !== false;
        return <Badge color={active ? 'green' : 'red'}>{active ? 'Active' : 'Inactive'}</Badge>;
      },
    },
    { key: 'users', header: 'Users', render: (r) => <span className="text-sm text-ink">{r.userCount}</span> },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (r) => {
        const locked = r.key === 'super_admin';
        return (
          <div className="flex justify-end gap-1">
            <Button size="sm" variant="secondary" icon={locked || !canEdit ? Lock : KeyRound} onClick={() => setPermRole(r)}>
              Permissions
            </Button>
            {canEdit && !locked && <IconButton title="Edit role" icon={Pencil} onClick={() => setFormRole(r)} />}
            {canToggle && !locked && r.key !== user.role && (
              <IconButton
                title={r.isActive !== false ? 'Deactivate role' : 'Activate role'}
                icon={Power}
                onClick={() => setStatusRole(r)}
                className={r.isActive !== false ? 'text-red-300 hover:bg-red-400/10' : 'text-green-300 hover:bg-green-400/10'}
              />
            )}
            {canDelete && !locked && (
              <IconButton title="Delete role" icon={Trash2} onClick={() => setDeleteRole(r)} className="text-red-300 hover:bg-red-400/10" />
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Administration"
          title="Role Management"
          subtitle="Create roles and choose exactly what each one can see and do."
          actions={
            canCreate && (
              <Button icon={Plus} onClick={() => setFormRole(null)}>
                Add role
              </Button>
            )
          }
        />
      </ShardPanel>

      <ShardPanel index={1} delay={0.15} cols={4} rows={3}>
        <div className="glass-panel edge-light">
          <DataTable columns={columns} rows={roles} loading={loading} error={error} onRetry={load} emptyMessage="No roles yet" />
        </div>
      </ShardPanel>

      <RoleFormModal open={formRole !== undefined} role={formRole} onClose={() => setFormRole(undefined)} onSaved={afterSave} />
      <PermissionsModal
        open={!!permRole}
        role={permRole}
        catalog={catalog}
        readOnly={!canEdit || permRole?.key === 'super_admin'}
        onClose={() => setPermRole(null)}
        onSaved={(saved) => afterSave(saved)}
      />
      <ConfirmDialog
        open={!!deleteRole}
        onClose={() => setDeleteRole(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        variant="danger"
        title="Delete role"
        confirmText="Delete"
        message={
          deleteRole?.isSystem
            ? `Delete the built-in role “${deleteRole?.name}”? It will not come back when the server restarts. Roles that still have users cannot be deleted. To restore it later, add a role with the same name.`
            : `Delete the role “${deleteRole?.name}”? This cannot be undone. Roles that still have users cannot be deleted.`
        }
      />
      <ConfirmDialog
        open={!!statusRole}
        onClose={() => setStatusRole(null)}
        onConfirm={confirmStatus}
        loading={togglingStatus}
        variant={statusRole?.isActive !== false ? 'danger' : 'primary'}
        title={statusRole?.isActive !== false ? 'Deactivate role' : 'Activate role'}
        confirmText={statusRole?.isActive !== false ? 'Deactivate' : 'Activate'}
        message={
          statusRole?.isActive !== false
            ? `All ${statusRole?.userCount ?? 0} user(s) with the role “${statusRole?.name}” will be signed out and blocked from logging in until the role is activated again.`
            : `Users with the role “${statusRole?.name}” will be able to log in again with its permissions.`
        }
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
