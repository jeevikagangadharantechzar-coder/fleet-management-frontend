import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Paperclip, ShieldAlert } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Pagination from '../../components/ui/Pagination';
import Toolbar from '../../components/ui/Toolbar';
import ExpenseModal from './ExpenseModal';
import { expenseService } from '../../services/fleetService';
import useResourceList from '../../hooks/useResourceList';
import useAuth from '../../hooks/useAuth';
import useSettings, { money } from '../../hooks/useSettings';
import { EXPENSE_STATUS_META } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import DateRangeFilter from '../../components/ui/DateRangeFilter';

/*
 * Fuel & Expenses. Users with expenses.view see the whole queue (accountants);
 * everyone else sees only their own expenses (the API enforces it).
 * Drivers add expenses from their trip (Driver cockpit → Add expense).
 */
export default function ExpensesPage() {
  const { hasPermission } = useAuth();
  const settings = useSettings();
  const seesAll = hasPermission('expenses.view');
  const list = useResourceList(expenseService.list, { initialFilters: { status: seesAll ? 'Pending' : '', category: '', from: '', to: '', flagged: '' }, entities: ['expenses', 'trips'] });
  const [openId, setOpenId] = useState(null);
  const [params, setParams] = useSearchParams();

  // Notification links: /expenses?open=<id>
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
      key: 'no',
      header: 'Expense',
      render: (e) => (
        <div>
          <p className="flex items-center gap-1.5 font-medium text-ink">
            {e.expenseNumber} · {e.category}
            {seesAll && e.flagCount > 0 && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${e.flags?.some((f) => f.severity === 'high') ? 'bg-red-500/15 text-red-300' : 'bg-amber-400/15 text-amber-300'}`}
                title={(e.flags || []).filter((f) => f.severity !== 'low').map((f) => f.message).join('\n')}
              >
                <ShieldAlert className="h-3 w-3" /> {e.flagCount}
              </span>
            )}
          </p>
          <p className="text-xs text-muted">
            {formatDate(e.expenseDate)} · {e.submittedBy?.name}
          </p>
        </div>
      ),
    },
    { key: 'trip', header: 'Trip', render: (e) => (e.trip ? <span className="text-sm text-ink">{e.trip.tripNumber}</span> : '—') },
    {
      key: 'amount',
      header: 'Amount',
      render: (e) => (
        <div>
          <span className="flex items-center gap-1.5 font-medium text-ink">
            {money(e.amount, e.currency)}
            {e.isHighValue && <AlertTriangle className="h-3.5 w-3.5 text-amber-300" aria-label="High value" />}
          </span>
          {e.originalCurrency && <span className="text-xs text-muted">{money(e.originalAmount, e.originalCurrency)}</span>}
        </div>
      ),
    },
    {
      key: 'receipt',
      header: 'Receipt',
      render: (e) =>
        e.attachments?.length || e.receipt ? (
          <span className="flex items-center gap-1 text-xs whitespace-nowrap text-green-300">
            <Paperclip className="h-3 w-3" /> {e.attachments?.length || 1} file{(e.attachments?.length || 1) === 1 ? '' : 's'}
          </span>
        ) : (
          <span className="text-xs text-amber-300">Missing</span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => {
        const m = EXPENSE_STATUS_META[e.status] || { label: e.status, badge: 'gray' };
        return (
          <div className="flex flex-wrap gap-1">
            <Badge color={m.badge} dot>
              {m.label}
            </Badge>
            {e.reconciled && <Badge color="green">Reconciled</Badge>}
          </div>
        );
      },
    },
    {
      key: 'open',
      header: '',
      className: 'text-right',
      render: (e) => (
        <Button size="sm" variant="secondary" onClick={() => setOpenId(e._id)}>
          {seesAll && e.status === 'Pending' ? 'Review' : 'Open'}
        </Button>
      ),
    },
  ];

  return (
    <>
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Finance"
          title={seesAll ? 'Fuel & expenses' : 'My expenses'}
          subtitle={seesAll ? 'Verify receipts, approve, return or reject, then record payment.' : 'Expenses you submitted and their review status. Add new ones from your trip.'}
        />
      </ShardPanel>

      <ShardPanel index={1} delay={0.12} cols={4} rows={1}>
        <div className="flex flex-wrap gap-2">
          {seesAll && (
            <button
              type="button"
              onClick={() => list.setFilter('flagged', list.filters.flagged ? '' : 'true')}
              aria-pressed={!!list.filters.flagged}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs transition-colors ${list.filters.flagged ? 'border-red-400/50 bg-red-500/10 text-red-200' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'}`}
            >
              <ShieldAlert className="h-3.5 w-3.5" /> Red flags only
            </button>
          )}
          {Object.entries(EXPENSE_STATUS_META).map(([k, m]) => (
            <button
              key={k}
              type="button"
              onClick={() => list.setFilter('status', list.filters.status === k ? '' : k)}
              className={`rounded-xl border px-3 py-1.5 text-xs transition-colors ${list.filters.status === k ? 'border-accent/50 bg-elevated text-ink shadow-[0_0_18px_-8px_rgba(56,189,248,0.7)]' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'}`}
            >
              {m.label}
              {list.filters.status === k && summary[k] && <span className="ml-1 font-semibold text-ink">{summary[k].count} · {money(summary[k].amount)}</span>}
            </button>
          ))}
        </div>
      </ShardPanel>

      <ShardPanel index={2} delay={0.18} cols={4} rows={3}>
        <div className="glass-panel edge-light">
          <Toolbar
            search={list.search}
            onSearch={list.setSearch}
            placeholder="Search expense number..."
            filters={[
              { key: 'category', placeholder: 'All categories', options: (settings?.expenseCategories || []).map((c) => ({ value: c, label: c })), value: list.filters.category, onChange: (v) => list.setFilter('category', v) },
            ]}
            extraActive={!!(list.filters.from || list.filters.to)}
            onClear={() => list.setFilters({ from: '', to: '' })}
          >
            <DateRangeFilter label="Expense date" from={list.filters.from} to={list.filters.to} onChange={(from, to) => list.setFilters({ from, to })} />
          </Toolbar>
          <DataTable
            columns={columns}
            rows={list.rows}
            loading={list.loading}
            error={list.error}
            onRetry={list.reload}
            emptyMessage={list.filters.status === 'Pending' && seesAll ? 'The review queue is empty' : 'No expenses match'}
          />
          <Pagination meta={list.meta} onPageChange={list.setPage} />
        </div>
      </ShardPanel>

      <ExpenseModal expenseId={openId} onClose={() => setOpenId(null)} onChanged={list.reload} />
    </>
  );
}
