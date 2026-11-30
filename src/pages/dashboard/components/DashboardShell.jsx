import { motion } from 'motion/react';
import { AlertCircle, Clock, RefreshCw } from 'lucide-react';
import PageHeader from '../../../components/ui/PageHeader';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import ShardPanel from '../../../components/cinematic/ShardPanel';
import GlassPanel from '../../../components/cinematic/GlassPanel';
import StatusDot from '../../../components/cinematic/StatusDot';
import AnimatedMetricCard from '../../../components/cinematic/AnimatedMetricCard';
import { EmptyState } from './DashboardLists';
import { staggerContainer, tableRowEnter, SHARD_LAND } from '../../../utils/motion';
import { tripStatusMeta } from '../../../utils/constants';
import { formatDate, formatTime } from '../../../utils/format';

// Shared building blocks for the per-area dashboards, matching the overview's look.

export const STEP = 0.065; // stagger between fragments assembling
export const at = (order) => 0.1 + order * STEP;

export function DashboardHeader({ eyebrow, title, subtitle, live }) {
  const { data, error, refreshing, loading, reload } = live;
  return (
    <ShardPanel index={0} delay={at(0)} tiles={false}>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={
          <div className="flex items-center gap-3">
            <motion.span
              key={data?.generatedAt || 'pending'}
              initial={{ scale: 0.92, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              className="hidden items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-3 py-2 text-xs text-muted sm:flex"
            >
              <StatusDot color={error ? 'red' : 'green'} pulse={!error} />
              {error ? 'Connection issue' : data ? `Live data · ${formatTime(data.generatedAt)}` : 'Connecting…'}
            </motion.span>
            <Button variant="secondary" size="sm" onClick={reload} disabled={refreshing || loading}>
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        }
      />
    </ShardPanel>
  );
}

export function LoadError({ live }) {
  if (!live.error || live.data) return null;
  return (
    <GlassPanel bodyClassName="flex flex-col items-center gap-3 p-10 text-center">
      <AlertCircle className="h-8 w-8 text-red-400" />
      <p className="text-sm text-muted">{live.error}</p>
      <Button variant="secondary" size="sm" onClick={live.reload}>
        Try again
      </Button>
    </GlassPanel>
  );
}

// KPI row: cards = [{ label, value, icon, description, accent }]
export function KpiRow({ cards, loading, className = 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3' }) {
  return (
    <div className={className}>
      {cards.map((k, i) => (
        <ShardPanel key={k.label} index={i + 1} delay={at(i + 1)} cols={2} rows={2}>
          <AnimatedMetricCard {...k} index={i} loading={loading} countDelay={at(i + 1) + SHARD_LAND} />
        </ShardPanel>
      ))}
    </div>
  );
}

// Compact trip list used by dispatch/driver dashboards.
export function TripList({ trips = [], emptyTitle, emptyText, showDriver = true }) {
  if (!trips.length) return <EmptyState icon={Clock} title={emptyTitle} text={emptyText} />;
  return (
    <motion.ul variants={staggerContainer} custom={{ stagger: 0.05 }} initial="hidden" animate="show" className="divide-y divide-line">
      {trips.map((t) => {
        const meta = tripStatusMeta(t.status);
        return (
          <motion.li key={t._id} variants={tableRowEnter} className="flex items-start justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.02]">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">
                <span className="text-accent">{t.tripNumber}</span> · {t.tripTitle}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted">
                {t.pickupLocation} → {t.destination}
              </p>
              <p className="mt-0.5 truncate text-xs text-faint">
                {formatDate(t.scheduledStartTime, true)}
                {t.vehicle && ` · ${t.vehicle.registrationNumber}`}
                {showDriver && (t.driver ? ` · ${t.driver.fullName}` : ' · No driver yet')}
              </p>
            </div>
            <Badge color={meta.badge} dot>
              {meta.label}
            </Badge>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}
