import { useCallback, useEffect, useState } from 'react';
import {
  Compass,
  Plus,
  Search,
  CheckCircle,
  Truck,
  UserCheck,
  Eye,
  Receipt,
  ClipboardCheck,
  Repeat,
  Ban,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import IconButton from '../../components/ui/IconButton';
import ActionMenu from '../../components/ui/ActionMenu';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import { Input, Select } from '../../components/ui/FormField';
import tripService from '../../services/tripService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import { TRIP_STATUS_META } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import TripFormModal from './TripFormModal';
import TripAssignModal from './TripAssignModal';
import TripStatusActionModal from './TripStatusActionModal';
import TripDetailsModal from './TripDetailsModal';
import TripExpenseModal from './TripExpenseModal';
import { useSearchParams } from 'react-router-dom';
import useOnDataChanged from '../../hooks/useOnDataChanged';
import DateRangeFilter from '../../components/ui/DateRangeFilter';

export default function TripsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [range, setRange] = useState({ from: '', to: '' }); // scheduled start date range
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [assignModalTrip, setAssignModalTrip] = useState(null);
  const [detailsTrip, setDetailsTrip] = useState(null);
  const [expenseTrip, setExpenseTrip] = useState(null);
  const [statusModal, setStatusModal] = useState({ trip: null, action: null, isOpen: false });

  const fetchTrips = useCallback(async (quiet) => {
    if (quiet !== true) setLoading(true);
    try {
      const data = await tripService.listTrips({
        page,
        limit: 10,
        search: debouncedSearch || undefined,
        status: status || undefined,
        from: range.from || undefined,
        to: range.to || undefined,
      });
      setRows(data.trips || []);
      setMeta(data.pagination || {
        page: data.page || 1,
        pages: data.totalPages || data.pages || 1,
        total: data.totalTrips || data.total || 0,
      });
    } catch (err) {
      toast.error('Failed to load trips: ' + getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, range]);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  // Live: reload (quietly) only when trips change on the server – no polling.
  useOnDataChanged(['trips'], () => fetchTrips(true));

  const canCreate = user?.role === 'super_admin' || user?.permissions?.includes('trips.create');
  const canAssign = user?.role === 'super_admin' || user?.permissions?.includes('trips.assign');
  const canApprove = user?.role === 'super_admin' || user?.permissions?.includes('trips.approve');
  const canCancel = user?.role === 'super_admin' || user?.permissions?.includes('trips.cancel');
  const canExpense = user?.role === 'super_admin' || user?.permissions?.includes('expenses.submit');

  // Notification links open a trip directly: /trips?open=<id>
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const openId = searchParams.get('open');
    if (!openId) return;
    tripService
      .getTripById(openId)
      .then(setDetailsTrip)
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setSearchParams({}, { replace: true }));
  }, [searchParams, setSearchParams]);

  const handleReview = async (trip) => {
    try {
      await tripService.reviewTrip(trip._id, '');
      toast.success(`Trip ${trip.tripNumber} reviewed and closed`);
      fetchTrips();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleApprove = async (trip) => {
    try {
      await tripService.approveTrip(trip._id);
      toast.success(`Trip ${trip.tripNumber} approved`);
      fetchTrips();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const getStatusBadge = (t) => {
    const raw = (t.status || '').toLowerCase().replace(/\s+/g, '_');
    const meta = TRIP_STATUS_META[raw] || { label: t.status, badge: 'blue' };
    return <Badge variant={meta.badge}>{meta.label || t.status}</Badge>;
  };

  const isPendingApproval = (t) => {
    const s = (t.status || '').toLowerCase();
    return s.includes('pending') || t.approvalStatus === 'Pending';
  };

  const isAssignable = (t) => {
    const s = (t.status || '').toLowerCase();
    return s === 'requested' || s === 'assigned' || (t.approvalStatus === 'Approved' && !t.vehicle);
  };

  const columns = [
    {
      key: 'tripNumber',
      header: 'Trip ID',
      render: (t) => (
        <div>
          <span className="font-semibold whitespace-nowrap text-slate-100">{t.tripNumber}</span>
          {t.tripTitle && <div className="text-xs text-slate-400 mt-0.5">{t.tripTitle}</div>}
        </div>
      ),
    },
    {
      key: 'route',
      header: 'Route',
      render: (t) => (
        <div className="text-sm">
          <div className="text-slate-200 font-medium">{t.pickupLocation || t.origin}</div>
          <div className="text-xs text-slate-400">→ {t.destination}</div>
          {t.customerName && <div className="text-[11px] text-slate-500">Client: {t.customerName}</div>}
        </div>
      ),
    },
    {
      key: 'timing',
      header: 'Schedule',
      render: (t) => (
        <div className="text-xs whitespace-nowrap text-slate-300">
          <div>{formatDate(t.scheduledStartTime || t.startTime)}</div>
          <div className="text-slate-400">→ {formatDate(t.expectedEndTime || t.endTime)}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => getStatusBadge(t),
    },
    {
      key: 'assignments',
      header: 'Vehicle & Driver',
      render: (t) => (
        <div className="text-xs">
          {t.vehicle ? (
            <div className="flex items-center gap-1 whitespace-nowrap text-slate-200" title={t.vehicle.name || t.vehicle.type}>
              <Truck className="h-3.5 w-3.5 text-brand" />
              <span>{t.vehicle.registrationNumber || t.vehicle.licensePlate}</span>
            </div>
          ) : (
            <span className="text-slate-500 italic">No vehicle</span>
          )}
          {t.driver ? (
            <div className="text-slate-300 flex items-center gap-1 mt-0.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t.driver.fullName || t.driver.user?.name || 'Driver'}</span>
            </div>
          ) : (
            <span className="text-slate-500 italic block mt-0.5">No driver</span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-px whitespace-nowrap text-right',
      render: (t) => {
        const pending = isPendingApproval(t);
        const assignable = isAssignable(t) && !pending;
        const active = !['completed', 'closed', 'cancelled', 'rejected'].includes((t.status || '').toLowerCase());
        const expensable = ['Accepted', 'In Progress', 'Paused', 'Completed'].includes(t.status);

        // One "next step" per row, in workflow order; everything else goes in the ⋯ menu.
        let next = null;
        if (canApprove && pending) next = { label: 'Approve', icon: CheckCircle, onClick: () => handleApprove(t) };
        else if (canAssign && assignable && !t.vehicle) next = { label: 'Assign', icon: Truck, onClick: () => setAssignModalTrip(t) };
        else if (canApprove && t.status === 'Completed') next = { label: 'Review & close', icon: ClipboardCheck, onClick: () => handleReview(t) };

        const canReject = canApprove && (pending || t.status === 'Requested');
        const canCancelTrip = canCancel && active;
        const menu = [
          canAssign && assignable && t.vehicle && { label: 'Reassign', icon: Repeat, onClick: () => setAssignModalTrip(t) },
          canExpense && expensable && { label: 'Add expense', icon: Receipt, onClick: () => setExpenseTrip(t) },
          (canReject || canCancelTrip) && ((canAssign && assignable && t.vehicle) || (canExpense && expensable)) && { divider: true },
          canReject && { label: 'Reject trip', icon: Ban, tone: 'danger', onClick: () => setStatusModal({ trip: t, action: 'reject', isOpen: true }) },
          canCancelTrip && { label: 'Cancel trip', icon: XCircle, tone: 'danger', onClick: () => setStatusModal({ trip: t, action: 'cancel', isOpen: true }) },
        ];

        return (
          <div className="flex items-center justify-end gap-1">
            {next && (
              <Button size="sm" variant="secondary" icon={next.icon} onClick={next.onClick} className="mr-1">
                {next.label}
              </Button>
            )}
            <IconButton icon={Eye} title="View details" onClick={() => setDetailsTrip(t)} />
            {/* Placeholder keeps alignment on rows with no extra actions */}
            {menu.some(Boolean) ? <ActionMenu items={menu} label={`More actions for ${t.tripNumber}`} /> : <span className="w-8" aria-hidden="true" />}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trip Management"
        subtitle="Schedule, assign, track, and review fleet missions"
        action={
          canCreate && (
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => {
                setEditingTrip(null);
                setFormModalOpen(true);
              }}
            >
              New Trip
            </Button>
          )
        }
      />

      {/* Filter toolbar card */}
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-panel edge-light">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[2fr_1fr_2fr_auto]">
          <Input
            icon={Search}
            placeholder="Search trip number, client, route..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="Requested">Requested</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Assigned">Assigned</option>
            <option value="Accepted">Accepted</option>
            <option value="In Progress">In Progress</option>
            <option value="Paused">Paused</option>
            <option value="Completed">Completed</option>
            <option value="Closed">Closed</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Rejected">Rejected</option>
          </Select>

          <DateRangeFilter
            label="Scheduled"
            from={range.from}
            to={range.to}
            onChange={(from, to) => {
              setRange({ from, to });
              setPage(1);
            }}
          />

          <div className="flex items-center justify-end">
            <Button
              variant="ghost"
              onClick={() => {
                setSearch('');
                setStatus('');
                setRange({ from: '', to: '' });
                setPage(1);
              }}
            >
              Clear Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Main Table with integrated global pagination */}
      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyMessage="No trips found matching criteria"
        pagination={
          meta
            ? {
                page: meta.page,
                totalPages: meta.pages || meta.totalPages,
                total: meta.total,
                onPageChange: (p) => setPage(p),
              }
            : null
        }
      />

      {/* Trip Form Modal */}
      <TripFormModal
        isOpen={formModalOpen}
        initialData={editingTrip}
        onClose={() => {
          setFormModalOpen(false);
          setEditingTrip(null);
        }}
        onSuccess={fetchTrips}
      />

      {/* Trip Assignment Modal */}
      <TripAssignModal
        trip={assignModalTrip}
        isOpen={Boolean(assignModalTrip)}
        onClose={() => setAssignModalTrip(null)}
        onSuccess={fetchTrips}
      />

      {/* Detailed Dossier Modal */}
      <TripDetailsModal
        trip={detailsTrip}
        isOpen={Boolean(detailsTrip)}
        onClose={() => setDetailsTrip(null)}
      />

      {/* Record Expense Modal */}
      <TripExpenseModal
        trip={expenseTrip}
        isOpen={Boolean(expenseTrip)}
        onClose={() => setExpenseTrip(null)}
        onSuccess={fetchTrips}
      />

      {/* Action / State Change Modal */}
      <TripStatusActionModal
        trip={statusModal.trip}
        action={statusModal.action}
        isOpen={statusModal.isOpen}
        onClose={() => setStatusModal({ trip: null, action: null, isOpen: false })}
        onSuccess={fetchTrips}
      />
    </div>
  );
}
