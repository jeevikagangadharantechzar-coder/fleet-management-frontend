import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import tripService from '../../services/tripService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/format';
import TripStatusActionModal from './TripStatusActionModal';
import useOnDataChanged from '../../hooks/useOnDataChanged';
import { TripLink } from '../../components/records/RecordViewer';

export default function PendingApprovalsPage() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [rejectModal, setRejectModal] = useState({ trip: null, isOpen: false });

  const fetchApprovals = useCallback(async (quiet) => {
    if (quiet !== true) setLoading(true);
    try {
      const data = await tripService.listTrips({
        page,
        limit: 10,
        approvalStatus: 'Pending',
      });
      setRows(data.trips || []);
      setMeta(data.pagination || {
        page: data.page || 1,
        pages: data.totalPages || data.pages || 1,
        total: data.totalTrips || data.total || 0,
      });
    } catch (err) {
      toast.error('Failed to load pending approvals: ' + getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchApprovals();
  }, [fetchApprovals]);

  // Live: a new trip needing approval appears without polling.
  useOnDataChanged(['trips'], () => fetchApprovals(true));

  const handleApprove = async (trip) => {
    try {
      await tripService.approveTrip(trip._id);
      toast.success(`Trip ${trip.tripNumber} approved`);
      fetchApprovals();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'tripNumber',
      header: 'Trip ID',
      render: (t) => <TripLink trip={t} className="font-semibold" />,
    },
    {
      key: 'route',
      header: 'Route Details',
      render: (t) => (
        <div className="text-sm">
          <div className="text-slate-200 font-medium">{t.pickupLocation || t.origin}</div>
          <div className="text-xs text-slate-400">→ {t.destination}</div>
          {t.purpose && <div className="text-xs text-brand/80 mt-1 italic">{t.purpose}</div>}
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Client / Customer',
      render: (t) => (
        <div className="text-xs text-slate-300">
          <div className="font-medium text-slate-100">{t.customerName || 'N/A'}</div>
          <div className="text-slate-400">{t.customerPhone}</div>
        </div>
      ),
    },
    {
      key: 'schedule',
      header: 'Schedule',
      render: (t) => (
        <div className="text-xs text-slate-300">
          <div>Start: {formatDate(t.scheduledStartTime || t.startTime)}</div>
          <div className="text-slate-400">End: {formatDate(t.expectedEndTime || t.endTime)}</div>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (t) => (
        <span className={`text-[11px] uppercase font-bold px-2 py-0.5 rounded ${
          t.priority === 'urgent' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
          t.priority === 'high' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
          'bg-slate-700 text-slate-300'
        }`}>
          {t.priority || 'Normal'}
        </span>
      ),
    },
    {
      key: 'approvalStatus',
      header: 'Status',
      render: () => <Badge variant="yellow">Pending Review</Badge>,
    },
    {
      key: 'actions',
      header: 'Decision',
      render: (t) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            icon={CheckCircle2}
            onClick={() => handleApprove(t)}
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={XCircle}
            onClick={() => setRejectModal({ trip: t, isOpen: true })}
          >
            Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending Approvals"
        subtitle="Review and authorize requested trips requiring administrative oversight"
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyMessage="No trips currently waiting for approval."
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

      <TripStatusActionModal
        trip={rejectModal.trip}
        action="reject"
        isOpen={rejectModal.isOpen}
        onClose={() => setRejectModal({ trip: null, isOpen: false })}
        onSuccess={fetchApprovals}
      />
    </div>
  );
}
