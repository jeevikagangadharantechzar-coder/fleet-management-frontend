import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Printer, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import Button from '../../components/ui/Button';
import Tabs from '../../components/ui/Tabs';
import Spinner from '../../components/ui/Spinner';
import { FormField } from '../../components/ui/FormField';
import DatePeriodFilter, { defaultPeriod, periodToRange } from '../../components/ui/DatePeriodFilter';
import Pagination from '../../components/ui/Pagination';
import { EmptyState } from '../dashboard/components/DashboardLists';
import { reportService } from '../../services/fleetService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import { money } from '../../hooks/useSettings';
import { formatDate, humanize } from '../../utils/format';

const PAGE_SIZES = [5, 10, 50, 100];
const MONEY_KEYS = /cost|total|expenses|maintenance|estimate|amount|Pending|Returned|Approved|Rejected|Paid|perKm/i;

// reportKey matters for `expenses`: a count in Cost per trip, an amount in Operating cost.
function fmt(key, value, reportKey) {
  if (value == null || value === '') return '—';
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) return formatDate(value, true);
  if (typeof value === 'number') {
    if (/pct/i.test(key)) return `${value}%`;
    const isCount = /count|trips|jobs/i.test(key) || (key === 'expenses' && reportKey === 'cost-per-trip');
    // Money before the km suffix, so costPerKm shows as ₹ rather than "km"
    if (!isCount && MONEY_KEYS.test(key)) return money(value);
    if (/km$/i.test(key)) return `${value.toLocaleString('en-IN')} km`;
    return value.toLocaleString('en-IN');
  }
  return String(value);
}

// Live reports from the API, with CSV export and browser print-to-PDF.
export default function ReportsPage() {
  const { hasPermission } = useAuth();
  const [defs, setDefs] = useState([]);
  const [key, setKey] = useState('');
  // One date filter: a single day, month or year (defaults to the current month).
  const [period, setPeriod] = useState(() => defaultPeriod('month'));
  const { from, to } = periodToRange(period);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    reportService
      .list()
      .then((d) => {
        setDefs(d);
        setKey(d[0]?.key || '');
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  // Re-run automatically whenever the report tab or a date changes.
  // An empty date is sent as-is; the server then uses its default (last 30 days).
  const requestId = useRef(0);
  useEffect(() => {
    if (!key) return undefined;
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await reportService.run(key, { from, to });
        if (id === requestId.current) setReport(data);
      } catch (err) {
        if (id === requestId.current) setError(getErrorMessage(err));
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [key, from, to]);

  const download = async () => {
    try {
      const blob = await reportService.exportCsv(key, { from, to });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${key}_${period.value || 'last-30-days'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const cols = useMemo(() => (report?.rows?.[0] ? Object.keys(report.rows[0]) : []), [report]);

  // Client-side paging: the API returns every row (totals are computed over all of them).
  // Back to page 1 whenever a new report result arrives.
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  useEffect(() => setPage(1), [report, pageSize]);
  const rowCount = report?.rows?.length || 0;
  const totalPages = Math.max(1, Math.ceil(rowCount / pageSize));
  const pageRows = useMemo(() => (report?.rows || []).slice((page - 1) * pageSize, page * pageSize), [report, page, pageSize]);

  const renderRow = (r, i) => (
    <tr key={i} className="border-b border-line/60 hover:bg-white/[0.02]">
      {cols.map((c) => (
        <td key={c} className="px-4 py-2.5 whitespace-nowrap text-ink">
          {fmt(c, r[c], report.key)}
        </td>
      ))}
    </tr>
  );

  return (
    <div className="space-y-5">
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader eyebrow="Intelligence" title="Reports" subtitle="Every figure is calculated live from trips, expenses and work orders." />
      </ShardPanel>

      {defs.length > 0 && <Tabs tabs={defs.map((d) => ({ value: d.key, label: d.title }))} value={key} onChange={setKey} layoutId="report-tabs" className="print:hidden" />}

      <GlassPanel bodyClassName="flex flex-wrap items-end gap-3 p-4" className="print:hidden">
        <FormField label="Period" htmlFor="r-period" hint={period.value ? undefined : 'No date selected – showing the last 30 days'}>
          <DatePeriodFilter id="r-period" value={period} onChange={setPeriod} />
        </FormField>
        {loading && <Spinner size="sm" className="mb-3" />}
        <div className="ml-auto flex gap-2">
          {hasPermission('reports.export') && (
            <Button variant="secondary" icon={Download} onClick={download} disabled={!report?.rows?.length}>
              CSV
            </Button>
          )}
          <Button variant="secondary" icon={Printer} onClick={() => window.print()} disabled={!report}>
            Print / PDF
          </Button>
        </div>
      </GlassPanel>

      {error && (
        <GlassPanel bodyClassName="p-0">
          <EmptyState icon={RefreshCw} title="Report failed" text={error} />
        </GlassPanel>
      )}
      {loading && !report && (
        <div className="flex justify-center py-12">
          <Spinner label="Running report..." />
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(report.totals).map(([k, v]) => (
              <div key={k} className="glass-panel edge-light p-4">
                <p className="text-[11px] tracking-[0.12em] text-faint uppercase">{humanize(k)}</p>
                <p className="mt-1 font-display text-lg font-semibold text-ink">{fmt(k, v, report.key)}</p>
              </div>
            ))}
          </div>
          <GlassPanel title={report.title} subtitle={`${formatDate(report.from)} – ${formatDate(report.to)} · generated ${formatDate(report.generatedAt, true)}`} bodyClassName="p-0">
            {!report.rows.length ? (
              <EmptyState icon={RefreshCw} title="No data for this period" text="Try a wider date range – figures appear as trips, expenses and work orders are recorded." />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-[#0d1624]">
                      {cols.map((c) => (
                        <th key={c} scope="col" className="px-4 py-3 text-left text-[11px] font-semibold tracking-[0.12em] whitespace-nowrap text-faint uppercase">
                          {humanize(c)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {/* Screen: current page only. Print / PDF: every row. */}
                  <tbody className="print:hidden">{pageRows.map(renderRow)}</tbody>
                  <tbody className="hidden print:table-row-group">{report.rows.map(renderRow)}</tbody>
                </table>
              </div>
            )}
            {rowCount > Math.min(...PAGE_SIZES) && (
              <Pagination
                page={page}
                totalPages={totalPages}
                total={rowCount}
                limit={pageSize}
                onPageChange={setPage}
                onLimitChange={setPageSize}
                pageSizeOptions={PAGE_SIZES}
                className="border-t border-line print:hidden"
              />
            )}
          </GlassPanel>
        </>
      )}
    </div>
  );
}
