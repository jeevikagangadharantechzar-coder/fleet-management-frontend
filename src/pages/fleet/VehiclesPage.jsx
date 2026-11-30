import { useState } from 'react';
import { AlertTriangle, FileWarning, Pencil, Plus, Power, Trash2, Wrench } from 'lucide-react';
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
import VehicleFormModal from './VehicleFormModal';
import WorkOrderFormModal from '../maintenance/WorkOrderFormModal';
import { vehicleService } from '../../services/fleetService';
import { getErrorMessage } from '../../services/api';
import useResourceList from '../../hooks/useResourceList';
import useAuth from '../../hooks/useAuth';
import { hasFormDraft } from '../../hooks/useFormDraft';
import useSettings from '../../hooks/useSettings';
import { LIVE_STATUS_META } from '../../utils/constants';
import { formatDate } from '../../utils/format';

// Vehicle registry with LIVE status (derived from trips and work orders by the API).
export default function VehiclesPage() {
  const { user, hasPermission } = useAuth();
  const settings = useSettings();
  const list = useResourceList(vehicleService.list, { initialFilters: { status: '', type: '', serviceDue: '' }, entities: ['vehicles', 'trips', 'maintenance'] });
  // undefined = closed, null = register. After a refresh, reopen the register form if it has unsaved entries.
  const [form, setForm] = useState(() => (hasPermission('vehicles.create') && hasFormDraft(user?._id, 'vehicle:new') ? null : undefined));
  const [confirm, setConfirm] = useState(null); // { kind: 'toggle'|'delete', vehicle }
  const [busy, setBusy] = useState(false);
  const [serviceFor, setServiceFor] = useState(null);
  const [filesOf, setFilesOf] = useState(null); // vehicle whose files are shown

  const act = async () => {
    setBusy(true);
    try {
      const v = confirm.vehicle;
      const res = confirm.kind === 'delete' ? await vehicleService.remove(v._id) : await vehicleService.setActive(v._id, !v.isActive);
      toast.success(res.message);
      setConfirm(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const summary = list.meta?.summary || {};
  const columns = [
    {
      key: 'vehicle',
      header: 'Vehicle',
      render: (v) => (
        <div>
          <p className="font-medium text-ink">{v.registrationNumber}</p>
          <p className="text-xs text-muted">
            {v.name} · {v.type}
            {v.requiredLicenceClass && ` · ${v.requiredLicenceClass}`}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => {
        const m = LIVE_STATUS_META[v.liveStatus] || { label: v.liveStatus, badge: 'gray' };
        return (
          <div className="space-y-1">
            <Badge color={m.badge} dot>
              {m.label}
            </Badge>
            {v.statusRef && <p className="text-[11px] text-faint">{v.statusRef}</p>}
          </div>
        );
      },
    },
    {
      key: 'odo',
      header: 'Odometer',
      render: (v) => (
        <div>
          <p className="text-sm text-ink">{v.currentOdometer?.toLocaleString('en-IN')} km</p>
          {v.nextServiceKm != null && (
            <p className={`flex items-center gap-1 text-xs ${v.serviceOverdue ? 'text-red-300' : v.serviceDue ? 'text-amber-300' : 'text-faint'}`}>
              {(v.serviceDue || v.serviceOverdue) && <AlertTriangle className="h-3 w-3" />}
              {v.serviceOverdue ? 'Service overdue' : 'Service at'} {v.nextServiceKm.toLocaleString('en-IN')} km
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'docs',
      header: 'Documents',
      render: (v) =>
        !v.documents?.length ? (
          <span className="text-xs text-faint">None</span>
        ) : v.documentsExpired ? (
          <Badge color="red" dot>
            {v.documentsExpired} expired
          </Badge>
        ) : v.documentsExpiring ? (
          <Badge color="yellow" dot>
            {v.documentsExpiring} expiring
          </Badge>
        ) : (
          <span className="flex items-center gap-1 text-xs text-muted">
            <FileWarning className="h-3 w-3 text-green-300" />
            {v.documents.length} valid · next {formatDate(v.documents.map((d) => d.expiryDate).sort()[0])}
          </span>
        ),
    },
    {
      key: 'files',
      header: 'Files',
      render: (v) => <FilesButton count={v.attachments?.length || 0} onClick={() => setFilesOf(v)} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (v) => (
        <div className="flex justify-end gap-1">
          {hasPermission('maintenance.request') && v.isActive && <IconButton icon={Wrench} title="Request service / report issue" onClick={() => setServiceFor(v)} />}
          {hasPermission('vehicles.edit') && <IconButton icon={Pencil} title="Edit" onClick={() => setForm(v)} />}
          {hasPermission('vehicles.edit') && (
            <IconButton icon={Power} title={v.isActive ? 'Deactivate' : 'Activate'} tone={v.isActive ? 'danger' : 'success'} onClick={() => setConfirm({ kind: 'toggle', vehicle: v })} />
          )}
          {hasPermission('vehicles.delete') && <IconButton icon={Trash2} title="Delete" tone="danger" onClick={() => setConfirm({ kind: 'delete', vehicle: v })} />}
        </div>
      ),
    },
  ];

  return (
    <>
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Fleet"
          title="Vehicles"
          subtitle="Live readiness for every vehicle – from real trips, work orders, documents and service thresholds."
          actions={
            hasPermission('vehicles.create') && (
              <Button icon={Plus} onClick={() => setForm(null)}>
                Register vehicle
              </Button>
            )
          }
        />
      </ShardPanel>

      <ShardPanel index={1} delay={0.12} cols={4} rows={1}>
        <div className="flex flex-wrap gap-2">
          {Object.entries(LIVE_STATUS_META)
            .filter(([k]) => k !== 'on_leave')
            .map(([k, m]) => (
              <button
                key={k}
                type="button"
                onClick={() => list.setFilter('status', list.filters.status === k ? '' : k)}
                className={`rounded-xl border px-3 py-1.5 text-xs transition-colors ${list.filters.status === k ? 'border-accent/50 bg-elevated text-ink shadow-[0_0_18px_-8px_rgba(56,189,248,0.7)]' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'}`}
              >
                {m.label} <span className="ml-1 font-semibold text-ink">{summary[k] || 0}</span>
              </button>
            ))}
        </div>
      </ShardPanel>

      <ShardPanel index={2} delay={0.18} cols={4} rows={3}>
        <div className="glass-panel edge-light">
          <Toolbar
            search={list.search}
            onSearch={list.setSearch}
            placeholder="Search registration, model or type..."
            filters={[
              { key: 'type', placeholder: 'All types', options: (settings?.vehicleTypes || []).map((t) => ({ value: t.name, label: t.name })), value: list.filters.type, onChange: (v) => list.setFilter('type', v) },
              { key: 'serviceDue', placeholder: 'Any service state', options: [{ value: 'true', label: 'Service due / overdue' }], value: list.filters.serviceDue, onChange: (v) => list.setFilter('serviceDue', v) },
            ]}
            extraActive={!!list.filters.status}
            onClear={() => list.setFilter('status', '')}
          />
          <DataTable columns={columns} rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} emptyMessage="No vehicles match – register your first vehicle to get started" />
          <Pagination meta={list.meta} onPageChange={list.setPage} />
        </div>
      </ShardPanel>

      <VehicleFormModal open={form !== undefined} vehicle={form} onClose={() => setForm(undefined)} onSaved={list.reload} />
      <AttachmentsViewModal
        open={!!filesOf}
        title={filesOf ? `${filesOf.registrationNumber} · files` : ''}
        subtitle={filesOf?.name}
        attachments={filesOf?.attachments}
        fetchBlob={(att) => vehicleService.attachmentBlob(filesOf._id, att._id)}
        onClose={() => setFilesOf(null)}
      />
      <WorkOrderFormModal open={!!serviceFor} vehicle={serviceFor} onClose={() => setServiceFor(null)} onSaved={list.reload} />
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={act}
        loading={busy}
        variant={confirm?.kind === 'delete' || confirm?.vehicle?.isActive ? 'danger' : 'primary'}
        title={confirm?.kind === 'delete' ? 'Delete vehicle' : confirm?.vehicle?.isActive ? 'Deactivate vehicle' : 'Activate vehicle'}
        confirmText={confirm?.kind === 'delete' ? 'Delete' : confirm?.vehicle?.isActive ? 'Deactivate' : 'Activate'}
        message={
          confirm?.kind === 'delete'
            ? `Delete ${confirm?.vehicle?.registrationNumber}? Vehicles with trip, expense or maintenance history can only be deactivated.`
            : confirm?.vehicle?.isActive
              ? `${confirm?.vehicle?.registrationNumber} will no longer be available for trips.`
              : `${confirm?.vehicle?.registrationNumber} will be available for trips again.`
        }
      />
    </>
  );
}
