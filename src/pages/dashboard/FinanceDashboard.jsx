import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertTriangle, BadgeCheck, CalendarRange, Hourglass, PieChart, Receipt, RotateCcw, Wallet } from 'lucide-react';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { EmptyState } from './components/DashboardLists';
import { DashboardHeader, KpiRow, LoadError, at } from './components/DashboardShell';
import dashboardService from '../../services/dashboardService';
import useLiveData from '../../hooks/useLiveData';
import { money } from '../../hooks/useSettings';
import { staggerContainer, tableRowEnter } from '../../utils/motion';
import { timeAgo } from '../../utils/format';

// Finance dashboard (permission: dashboard.finance) – the accountant's queue and totals.
export default function FinanceDashboard() {
  const live = useLiveData(dashboardService.finance, { entities: ['expenses', 'trips'], errorMessage: 'Failed to load the finance dashboard' });
  const d = live.data;
  const k = d?.kpis;
  const cur = d?.currency;

  const cards = [
    { label: 'Pending review', value: k?.pending.count ?? 0, icon: Hourglass, accent: 'amber', description: k ? money(k.pending.amount, cur) : '' },
    { label: 'Approved today', value: k?.approvedToday.count ?? 0, icon: BadgeCheck, accent: 'green', description: k ? money(k.approvedToday.amount, cur) : '' },
    { label: 'This month', value: k?.month.count ?? 0, icon: CalendarRange, accent: 'sky', description: k ? `${money(k.month.amount, cur)} approved` : '' },
    { label: 'Returned', value: k?.returned.count ?? 0, icon: RotateCcw, accent: 'indigo', description: 'Waiting for the submitter' },
    { label: 'Awaiting payment', value: k?.awaitingPayment.count ?? 0, icon: Wallet, accent: 'teal', description: k ? money(k.awaitingPayment.amount, cur) : '' },
    { label: 'Paid, unreconciled', value: k?.unreconciled.count ?? 0, icon: Receipt, accent: 'red', description: k ? money(k.unreconciled.amount, cur) : '' },
  ];
  const max = Math.max(1, ...(d?.byCategory || []).map((c) => c.amount));

  return (
    <div className="space-y-6">
      <DashboardHeader eyebrow="Finance" title="Finance dashboard" subtitle="Expense queue, approvals and payments" live={live} />
      <LoadError live={live} />
      <KpiRow cards={cards} loading={live.loading} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ShardPanel index={7} delay={at(7)} cols={4} rows={2} className="lg:col-span-7">
          <GlassPanel
            title="Review queue"
            subtitle="Oldest first"
            icon={Hourglass}
            iconColor="text-amber-300"
            bodyClassName="p-0"
            action={
              <Link to="/expenses">
                <Button size="sm" variant="secondary">
                  Open queue
                </Button>
              </Link>
            }
          >
            {d?.queue.length ? (
              <motion.ul variants={staggerContainer} custom={{ stagger: 0.05 }} initial="hidden" animate="show" className="divide-y divide-line">
                {d.queue.map((e) => (
                  <motion.li key={e._id} variants={tableRowEnter}>
                    <Link to={`/expenses?open=${e._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-white/[0.02]">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {e.expenseNumber} · {e.category}
                          {e.trip && <span className="text-muted"> · {e.trip}</span>}
                        </p>
                        <p className="text-xs text-faint">
                          {e.submittedBy} · {timeAgo(e.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {!e.hasReceipt && <Badge color="yellow">No receipt</Badge>}
                        {e.isHighValue && <AlertTriangle className="h-4 w-4 text-amber-300" aria-label="High value" />}
                        <span className="text-sm font-semibold text-ink">{money(e.amount, e.currency)}</span>
                      </div>
                    </Link>
                  </motion.li>
                ))}
              </motion.ul>
            ) : (
              <EmptyState icon={BadgeCheck} title="Queue is clear" text="New expenses submitted by drivers appear here." />
            )}
          </GlassPanel>
        </ShardPanel>
        <ShardPanel index={8} delay={at(8)} cols={3} rows={2} className="lg:col-span-5">
          <GlassPanel title="This month by category" subtitle="Approved and paid" icon={PieChart}>
            {d?.byCategory.length ? (
              <ul className="space-y-3">
                {d.byCategory.map((c) => (
                  <li key={c.category}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-ink">{c.category}</span>
                      <span className="text-muted">{money(c.amount, cur)}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${(c.amount / max) * 100}%` }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={PieChart} title="No approved expenses this month" text="Category totals appear after approvals." />
            )}
          </GlassPanel>
        </ShardPanel>
      </div>
    </div>
  );
}
