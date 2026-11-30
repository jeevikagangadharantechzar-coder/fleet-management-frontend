import { useEffect, useState } from 'react';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Pagination from '../../components/ui/Pagination';
import Toolbar from '../../components/ui/Toolbar';
import { auditService } from '../../services/fleetService';
import useResourceList from '../../hooks/useResourceList';
import { formatDate, humanize } from '../../utils/format';
import DateRangeFilter from '../../components/ui/DateRangeFilter';

const TONE = (action) => (/fail|delete|reject|cancel|deactivate/.test(action) ? 'red' : /create|approve|complete|activate|pay/.test(action) ? 'green' : 'blue');

// Read-only, immutable audit trail of every important change.
export default function AuditLogPage() {
  const list = useResourceList(auditService.list, { initialFilters: { entityType: '', from: '', to: '' }, limit: 20 });
  const [facets, setFacets] = useState({ entityTypes: [] });
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    auditService.facets().then(setFacets).catch(() => {});
  }, []);

  const columns = [
    { key: 'at', header: 'When', render: (a) => <span className="text-sm whitespace-nowrap text-ink">{formatDate(a.at, true)}</span> },
    {
      key: 'actor',
      header: 'Who',
      render: (a) => (
        <div>
          <p className="text-sm text-ink">{a.actorName || 'Anonymous'}</p>
          <p className="text-xs text-faint">{a.actorRole || ''}</p>
        </div>
      ),
    },
    { key: 'action', header: 'Action', render: (a) => <Badge color={TONE(a.action)}>{a.action}</Badge> },
    {
      key: 'summary',
      header: 'Details',
      render: (a) => (
        <div className="max-w-md">
          <p className="truncate text-sm text-ink">{a.summary}</p>
          {(a.before || a.after) && (
            <button type="button" className="text-xs text-accent hover:underline" onClick={() => setExpanded(expanded === a._id ? null : a._id)}>
              {expanded === a._id ? 'Hide changes' : 'Show changes'}
            </button>
          )}
          {expanded === a._id && (
            <pre className="mt-2 max-h-48 overflow-auto rounded-lg border border-line bg-deep/70 p-2 text-[11px] text-muted">{JSON.stringify({ before: a.before, after: a.after }, null, 2)}</pre>
          )}
        </div>
      ),
    },
    { key: 'ip', header: 'IP', render: (a) => <span className="text-xs text-faint">{a.ip || '—'}</span> },
  ];

  return (
    <>
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader eyebrow="Governance" title="Audit log" subtitle="Who did what and when. Entries can never be edited or deleted." />
      </ShardPanel>
      <ShardPanel index={1} delay={0.15} cols={4} rows={3}>
        <div className="glass-panel edge-light">
          <Toolbar
            search={list.search}
            onSearch={list.setSearch}
            placeholder="Search person, action, trip number..."
            filters={[{ key: 'entityType', placeholder: 'All areas', options: facets.entityTypes.map((t) => ({ value: t, label: humanize(t) })), value: list.filters.entityType, onChange: (v) => list.setFilter('entityType', v) }]}
            extraActive={!!(list.filters.from || list.filters.to)}
            onClear={() => list.setFilters({ from: '', to: '' })}
          >
            <DateRangeFilter label="Date" from={list.filters.from} to={list.filters.to} onChange={(from, to) => list.setFilters({ from, to })} />
          </Toolbar>
          <DataTable columns={columns} rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} emptyMessage="No audit entries match" />
          <Pagination meta={list.meta} onPageChange={list.setPage} />
        </div>
      </ShardPanel>
    </>
  );
}
