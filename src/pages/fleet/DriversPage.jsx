import { useState } from 'react';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Pagination from '../../components/ui/Pagination';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import IconButton from '../../components/ui/IconButton';
import Toolbar from '../../components/ui/Toolbar';
import AttachmentsViewModal from '../../components/ui/AttachmentsViewModal';
import FilesButton from '../../components/ui/FilesButton';
import DriverFormModal from './DriverFormModal';
import { driverService } from '../../services/fleetService';
import { getErrorMessage } from '../../services/api';
import useResourceList from '../../hooks/useResourceList';
import useAuth from '../../hooks/useAuth';
import { hasFormDraft } from '../../hooks/useFormDraft';
import { LIVE_STATUS_META } from '../../utils/constants';
import { daysUntil, formatDate } from '../../utils/format';

const LICENCE = { valid: { label: 'Valid', badge: 'green' }, expiring: { label: 'Expiring', badge: 'yellow' }, expired: { label: 'Expired', badge: 'red' }, none: { label: '—', badge: 'gray' } };

// Driver registry with live status and licence validity.
export default function DriversPage() {
  const { user, hasPermission } = useAuth();
  const list = useResourceList(driverService.list, { initialFilters: { status: '', licence: '' }, entities: ['drivers', 'trips', 'users'] });
  // undefined = closed, null = register. After a refresh, reopen the register form if it has unsaved entries.
  const [form, setForm] = useState(() => (hasPermission('drivers.create') && hasFormDraft(user?._id, 'driver:new') ? null : undefined));
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [filesOf, setFilesOf] = useState(null); // driver whose files are shown

  const act = async () => {
    setBusy(true);
    try {
      const d = confirm.driver;
      const res = confirm.kind === 'delete' ? await driverService.remove(d._id) : await driverService.setActive(d._id, !d.isActive);
      toast.success(res.message);
      setConfirm(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      key: 'driver',
      header: 'Driver',
      render: (d) => (
        <div>
          <p className="font-medium text-ink">{d.fullName}</p>
          <p className="text-xs text-muted">
            {d.phone}
            {d.user?.email && ` · ${d.user.email}`}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => {
        const m = LIVE_STATUS_META[d.liveStatus] || { label: d.liveStatus, badge: 'gray' };
        return (
          <div className="space-y-1">
            <Badge color={m.badge} dot>
              {m.label}
            </Badge>
            {d.statusRef && <p className="text-[11px] text-faint">{d.statusRef}</p>}
          </div>
        );
      },
    },
    {
      key: 'licence',
      header: 'Licence',
      render: (d) => {
        const m = LICENCE[d.licenceState] || LICENCE.none;
        const days = daysUntil(d.licenseExpiryDate);
        return (
          <div>
            <p className="text-sm text-ink">
              {d.licenseNumber} <span className="text-xs text-faint">{(d.licenseClass || []).join(', ')}</span>
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
              <Badge color={m.badge}>{m.label}</Badge>
              {formatDate(d.licenseExpiryDate)}
              {days >= 0 && d.licenceState !== 'valid' && ` · ${days} days`}
            </p>
          </div>
        );
      },
    },
    {
      key: 'files',
      header: 'Files',
      render: (d) => <FilesButton count={d.attachments?.length || 0} onClick={() => setFilesOf(d)} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (d) => (
        <div className="flex justify-end gap-1">
          {hasPermission('drivers.edit') && <IconButton icon={Pencil} title="Edit" onClick={() => setForm(d)} />}
          {hasPermission('drivers.edit') && (
            <IconButton icon={Power} title={d.isActive ? 'Deactivate' : 'Activate'} tone={d.isActive ? 'danger' : 'success'} onClick={() => setConfirm({ kind: 'toggle', driver: d })} />
          )}
          {hasPermission('drivers.delete') && <IconButton icon={Trash2} title="Delete" tone="danger" onClick={() => setConfirm({ kind: 'delete', driver: d })} />}
        </div>
      ),
    },
  ];

  return (
    <>
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Fleet"
          title="Drivers"
          subtitle="Driver profiles, licence validity and live availability."
          actions={
            hasPermission('drivers.create') && (
              <Button icon={Plus} onClick={() => setForm(null)}>
                Register driver
              </Button>
            )
          }
        />
      </ShardPanel>

      <ShardPanel index={1} delay={0.15} cols={4} rows={3}>
        <div className="glass-panel edge-light">
          <Toolbar
            search={list.search}
            onSearch={list.setSearch}
            placeholder="Search name, phone or licence..."
            filters={[
              {
                key: 'status',
                placeholder: 'All statuses',
                options: Object.entries(LIVE_STATUS_META).filter(([k]) => k !== 'under_maintenance').map(([value, m]) => ({ value, label: m.label })),
                value: list.filters.status,
                onChange: (v) => list.setFilter('status', v),
              },
              {
                key: 'licence',
                placeholder: 'Any licence state',
                options: [
                  { value: 'expiring', label: 'Licence expiring' },
                  { value: 'expired', label: 'Licence expired' },
                  { value: 'valid', label: 'Licence valid' },
                ],
                value: list.filters.licence,
                onChange: (v) => list.setFilter('licence', v),
              },
            ]}
          />
          <DataTable columns={columns} rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} emptyMessage="No drivers yet – register a driver linked to a user account" />
          <Pagination meta={list.meta} onPageChange={list.setPage} />
        </div>
      </ShardPanel>

      <DriverFormModal open={form !== undefined} driver={form} onClose={() => setForm(undefined)} onSaved={list.reload} />
      <AttachmentsViewModal
        open={!!filesOf}
        title={filesOf ? `${filesOf.fullName} · files` : ''}
        subtitle={filesOf?.licenseNumber}
        attachments={filesOf?.attachments}
        fetchBlob={(att) => driverService.attachmentBlob(filesOf._id, att._id)}
        onClose={() => setFilesOf(null)}
      />
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={act}
        loading={busy}
        variant={confirm?.kind === 'delete' || confirm?.driver?.isActive ? 'danger' : 'primary'}
        title={confirm?.kind === 'delete' ? 'Delete driver' : confirm?.driver?.isActive ? 'Deactivate driver' : 'Activate driver'}
        confirmText={confirm?.kind === 'delete' ? 'Delete' : confirm?.driver?.isActive ? 'Deactivate' : 'Activate'}
        message={
          confirm?.kind === 'delete'
            ? `Delete ${confirm?.driver?.fullName}? Drivers with trip history can only be deactivated.`
            : confirm?.driver?.isActive
              ? `${confirm?.driver?.fullName} will not be assignable to trips.`
              : `${confirm?.driver?.fullName} can be assigned to trips again.`
        }
      />
    </>
  );
}
