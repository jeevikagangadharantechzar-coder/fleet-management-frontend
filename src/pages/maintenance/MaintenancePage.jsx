import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Pagination from '../../components/ui/Pagination';
import Toolbar from '../../components/ui/Toolbar';
import WorkOrderFormModal from './WorkOrderFormModal';
import WorkOrderModal from './WorkOrderModal';
import { maintenanceService } from '../../services/fleetService';
import useResourceList from '../../hooks/useResourceList';
import useAuth from '../../hooks/useAuth';
import { money } from '../../hooks/useSettings';
import { PRIORITY_META, WORK_ORDER_STATUS_META } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import DateRangeFilter from '../../components/ui/DateRangeFilter';

// Maintenance work orders: requests → inspection → work → completion (vehicle released).
export default function MaintenancePage() {
  const { hasPermission } = useAuth();
  const list = useResourceList(maintenanceService.list, { initialFilters: { status: 'open', priority: '', from: '', to: '' }, entities: ['maintenance', 'vehicles'] });
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    const id = params.get('open');
    if (id) {
      setOpenId(id);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const summary = list.meta?.summary || {};
  const columns = [
    {
      key: 'wo',
      header: 'Work order',
      render: (w) => (
        <div>
          <p className="font-medium text-ink">
            {w.woNumber} · {w.title}
          </p>
          <p className="text-xs text-muted">
            {w.maintenanceType} · {w.requestType} · {formatDate(w.createdAt)}
          </p>
        </div>
      ),
    },
    { key: 'vehicle', header: 'Vehicle', render: (w) => <span className="text-sm text-ink">{w.vehicle?.registrationNumber || '—'}</span> },
    { key: 'priority', header: 'Priority', render: (w) => <Badge color={PRIORITY_META[w.priority]?.badge}>{w.priority}</Badge> },
    {
      key: 'cost',
      header: 'Cost',
      render: (w) => <span className="text-sm text-ink">{w.actualCost != null ? money(w.actualCost) : w.estimate ? `≈ ${money(w.estimate)}` : '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (w) => {
        const m = WORK_ORDER_STATUS_META[w.status] || { label: w.status, badge: 'gray' };
        return (
          <Badge color={m.badge} dot>
            {m.label}
          </Badge>
        );
      },
    },
    {
      key: 'open',
      header: '',
      className: 'text-right',
      render: (w) => (
        <Button size="sm" variant="secondary" onClick={() => setOpenId(w._id)}>
          Open
        </Button>
      ),
    },
  ];

  return (
    <>
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Fleet"
          title="Maintenance"
          subtitle="Work requests, inspections, repairs and service history."
          actions={
            hasPermission('maintenance.request') && (
              <Button icon={Plus} onClick={() => setCreating(true)}>
                New request
              </Button>
            )
          }
        />
      </ShardPanel>

      <ShardPanel index={1} delay={0.12} cols={4} rows={1}>
        <div className="flex flex-wrap gap-2">
          {[['open', 'Open'], ...Object.entries(WORK_ORDER_STATUS_META).map(([k, m]) => [k, m.label])].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => list.setFilter('status', list.filters.status === k ? '' : k)}
              className={`rounded-xl border px-3 py-1.5 text-xs transition-colors ${list.filters.status === k ? 'border-accent/50 bg-elevated text-ink shadow-[0_0_18px_-8px_rgba(56,189,248,0.7)]' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'}`}
            >
              {label}
              {k !== 'open' && <span className="ml-1 font-semibold text-ink">{summary[k] || 0}</span>}
            </button>
          ))}
        </div>
      </ShardPanel>

      <ShardPanel index={2} delay={0.18} cols={4} rows={3}>
        <div className="glass-panel edge-light">
          <Toolbar
            search={list.search}
            onSearch={list.setSearch}
            placeholder="Search WO number or title..."
            filters={[{ key: 'priority', placeholder: 'All priorities', options: Object.keys(PRIORITY_META).map((p) => ({ value: p, label: p })), value: list.filters.priority, onChange: (v) => list.setFilter('priority', v) }]}
            extraActive={!!(list.filters.from || list.filters.to)}
            onClear={() => list.setFilters({ from: '', to: '' })}
          >
            <DateRangeFilter label="Requested" from={list.filters.from} to={list.filters.to} onChange={(from, to) => list.setFilters({ from, to })} />
          </Toolbar>
          <DataTable columns={columns} rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} emptyMessage="No work orders match" />
          <Pagination meta={list.meta} onPageChange={list.setPage} />
        </div>
      </ShardPanel>

      <WorkOrderFormModal open={creating} onClose={() => setCreating(false)} onSaved={list.reload} />
      <WorkOrderModal id={openId} onClose={() => setOpenId(null)} onChanged={list.reload} />
    </>
  );
}
