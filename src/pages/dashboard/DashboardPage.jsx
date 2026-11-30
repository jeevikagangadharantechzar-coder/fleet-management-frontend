import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  CircleCheckBig,
  ClipboardCheck,
  FileWarning,
  IdCard,
  PieChart as PieIcon,
  RefreshCw,
  Route,
  TrendingUp,
  Truck,
  Wallet,
  Wrench,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import GlassPanel from '../../components/cinematic/GlassPanel';
import ShardPanel from '../../components/cinematic/ShardPanel';
import AnimatedMetricCard from '../../components/cinematic/AnimatedMetricCard';
import AnimatedChartPanel from '../../components/cinematic/AnimatedChartPanel';
import StatusDot from '../../components/cinematic/StatusDot';
import FleetStatusChart from './components/FleetStatusChart';
import TripActivityChart, { TripActivityLegend } from './components/TripActivityChart';
import MonthlyExpensesChart from './components/MonthlyExpensesChart';
import { ActivityTimeline, DocumentAlertsList, RecentTripsTable, UpcomingMaintenanceList } from './components/DashboardLists';
import dashboardService from '../../services/dashboardService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import useIntro from '../../hooks/useIntro';
import { formatCurrency, formatTime } from '../../utils/format';
import { SHARD_LAND } from '../../utils/motion';
import useOnDataChanged from '../../hooks/useOnDataChanged';

function buildKpis(k) {
  const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
  return [
    {
      label: 'Total Vehicles',
      value: k.totalVehicles,
      icon: Truck,
      accent: 'sky',
      description: k.totalVehicles ? 'Active fleet, excluding inactive units' : 'No vehicles registered yet',
    },
    {
      label: 'Available Vehicles',
      value: k.availableVehicles,
      icon: CircleCheckBig,
      accent: 'green',
      description: k.totalVehicles ? `${pct(k.availableVehicles, k.totalVehicles)}% of fleet ready to dispatch` : 'Ready for dispatch',
    },
    {
      label: 'Active Trips',
      value: k.activeTrips,
      icon: Route,
      accent: 'indigo',
      description: `${k.inProgressTrips} in progress right now`,
    },
    {
      label: 'Drivers',
      value: k.totalDrivers,
      icon: IdCard,
      accent: 'teal',
      description: `${k.availableDrivers} available for assignment`,
    },
    {
      label: 'Maintenance Alerts',
      value: k.maintenanceAlerts,
      icon: Wrench,
      accent: 'amber',
      description: `${k.underMaintenance} in workshop · ${k.serviceDueSoon} due within 7 days`,
    },
    {
      label: 'Pending Approvals',
      value: k.pendingApprovals,
      icon: ClipboardCheck,
      accent: 'red',
      description: `${k.pendingTrips} trips · ${k.pendingExpenses} expenses awaiting review`,
    },
  ];
}

const EMPTY_KPIS = buildKpis({
  totalVehicles: 0,
  availableVehicles: 0,
  activeTrips: 0,
  inProgressTrips: 0,
  totalDrivers: 0,
  availableDrivers: 0,
  maintenanceAlerts: 0,
  underMaintenance: 0,
  serviceDueSoon: 0,
  pendingApprovals: 0,
  pendingTrips: 0,
  pendingExpenses: 0,
});

// Time between consecutive fragments in the assemble sequence.
const STEP = 0.065;
// How long a fragment takes to lock in before its content is visible.
const LAND = SHARD_LAND;

export default function DashboardPage() {
  const { user } = useAuth();
  const t = useIntro();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError(null);
    try {
      setData(await dashboardService.overview());
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Live: figures refresh when trips, expenses, vehicles, drivers or work orders change.
  useOnDataChanged(['trips', 'expenses', 'vehicles', 'drivers', 'maintenance'], load);

  /*
   * Assemble order: heading → 6 KPI cards → charts → tables/timeline.
   * at(n) is the moment fragment n starts flying in.
   */
  const at = (order) => (order === 0 ? t.heading : t.cards + (order - 1) * STEP);

  const firstName = user.name.split(' ')[0];
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const kpis = data ? buildKpis(data.kpis) : EMPTY_KPIS;
  const expenseTotal = data?.monthlyExpenses.reduce((s, m) => s + m.total, 0) || 0;

  return (
    <div className="space-y-6">
      <ShardPanel index={0} delay={at(0)} tiles={false}>
        <PageHeader
          eyebrow="Fleet overview"
          title={`Welcome back, ${firstName}`}
          subtitle={today}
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
              <Button variant="secondary" size="sm" onClick={() => load(true)} disabled={refreshing || loading}>
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          }
        />
      </ShardPanel>

      {error && !data && (
        <GlassPanel bodyClassName="flex flex-col items-center gap-3 p-10 text-center">
          <AlertCircle className="h-8 w-8 text-red-400" />
          <p className="text-sm text-muted">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => load(true)}>
            Try again
          </Button>
        </GlassPanel>
      )}

      {/* KPI cards – each one assembles from 6 glass shards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        {kpis.map((k, i) => (
          <ShardPanel key={k.label} index={i + 1} delay={at(i + 1)} cols={2} rows={2}>
            <AnimatedMetricCard {...k} index={i} loading={loading} countDelay={at(i + 1) + LAND} />
          </ShardPanel>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ShardPanel index={7} delay={at(7)} cols={3} rows={3} className="lg:col-span-5 xl:col-span-4">
          <AnimatedChartPanel
            revealAt={at(7) + LAND}
            height="auto"
            loading={loading}
            title="Fleet status distribution"
            subtitle="Vehicles by current status"
            icon={PieIcon}
          >
            <FleetStatusChart data={data?.fleetStatus} />
          </AnimatedChartPanel>
        </ShardPanel>

        <ShardPanel index={8} delay={at(8)} cols={4} rows={2} className="lg:col-span-7 xl:col-span-8">
          <AnimatedChartPanel
            revealAt={at(8) + LAND}
            height={380}
            loading={loading}
            title="Trip activity"
            subtitle="Created vs completed · last 7 days"
            icon={TrendingUp}
            iconColor="text-indigo-300"
            glow="99,102,241"
            action={<TripActivityLegend />}
          >
            <TripActivityChart data={data?.tripActivity} />
          </AnimatedChartPanel>
        </ShardPanel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ShardPanel index={9} delay={at(9)} cols={3} rows={2} className="lg:col-span-5">
          <AnimatedChartPanel
            revealAt={at(9) + LAND}
            height={260}
            loading={loading}
            title="Monthly expenses"
            subtitle="Approved expenses · last 6 months"
            icon={Wallet}
            iconColor="text-teal-300"
            glow="45,212,191"
            action={
              <div className="text-right">
                <p className="tabular text-sm font-semibold text-ink">{formatCurrency(expenseTotal)}</p>
                <p className="text-[11px] text-faint">6-month total</p>
              </div>
            }
          >
            <MonthlyExpensesChart data={data?.monthlyExpenses} />
          </AnimatedChartPanel>
        </ShardPanel>

        <ShardPanel index={10} delay={at(10)} cols={4} rows={2} className="lg:col-span-7">
          <GlassPanel className="h-full" bodyClassName="" title="Recent trips" subtitle="Latest trip requests and their status" icon={Route} iconColor="text-indigo-300">
            {loading ? <SkeletonRows /> : <RecentTripsTable trips={data?.recentTrips} />}
          </GlassPanel>
        </ShardPanel>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ShardPanel index={11} delay={at(11)} cols={2} rows={3}>
          <GlassPanel className="h-full" bodyClassName="" title="Upcoming maintenance" subtitle="Scheduled and in-progress work" icon={Wrench} iconColor="text-amber-300">
            {loading ? <SkeletonRows /> : <UpcomingMaintenanceList items={data?.upcomingMaintenance} />}
          </GlassPanel>
        </ShardPanel>
        <ShardPanel index={12} delay={at(12)} cols={2} rows={3}>
          <GlassPanel className="h-full" bodyClassName="" title="Document expiry alerts" subtitle="Expired or expiring in 30 days" icon={FileWarning} iconColor="text-red-300">
            {loading ? <SkeletonRows /> : <DocumentAlertsList items={data?.documentAlerts} />}
          </GlassPanel>
        </ShardPanel>
        <ShardPanel index={13} delay={at(13)} cols={2} rows={3} className="md:col-span-2 xl:col-span-1">
          <GlassPanel className="h-full" bodyClassName="" title="Recent system activity" subtitle="Sign-ins and account changes" icon={Activity}>
            {loading ? <SkeletonRows /> : <ActivityTimeline events={data?.recentActivity ?? null} />}
          </GlassPanel>
        </ShardPanel>
      </div>
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="space-y-3 p-5">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="skeleton h-9 w-9 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-2/3" />
            <div className="skeleton h-2.5 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
