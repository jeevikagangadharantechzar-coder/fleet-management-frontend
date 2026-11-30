import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutDashboard, LockKeyhole, Navigation, ShieldCheck, Truck, Wallet, Wrench } from 'lucide-react';
import Tabs from '../../components/ui/Tabs';
import GlassPanel from '../../components/cinematic/GlassPanel';
import useAuth from '../../hooks/useAuth';
import DashboardPage from './DashboardPage';
import AdminDashboard from './AdminDashboard';
import DispatchDashboard from './DispatchDashboard';
import DriverDashboard from './DriverDashboard';
import FinanceDashboard from './FinanceDashboard';
import MaintenanceDashboard from './MaintenanceDashboard';

/*
 * Dashboard hub. Each dashboard is a separate permission granted from Role
 * Management; the user sees only the dashboards their role has been given.
 * With more than one, tabs switch between them (kept in the URL: ?view=).
 */
const DASHBOARDS = [
  { value: 'overview', label: 'Fleet overview', icon: LayoutDashboard, permission: 'dashboard.overview', Component: DashboardPage },
  { value: 'admin', label: 'Administration', icon: ShieldCheck, permission: 'dashboard.admin', Component: AdminDashboard },
  { value: 'dispatch', label: 'Dispatch', icon: Navigation, permission: 'dashboard.dispatch', Component: DispatchDashboard },
  { value: 'driver', label: 'My driving', icon: Truck, permission: 'dashboard.driver', Component: DriverDashboard },
  { value: 'finance', label: 'Finance', icon: Wallet, permission: 'dashboard.finance', Component: FinanceDashboard },
  { value: 'maintenance', label: 'Maintenance', icon: Wrench, permission: 'dashboard.maintenance', Component: MaintenanceDashboard },
];

export default function DashboardHub() {
  const { hasPermission } = useAuth();
  const [params, setParams] = useSearchParams();
  const granted = useMemo(() => DASHBOARDS.filter((d) => hasPermission(d.permission)), [hasPermission]);

  if (!granted.length) {
    return (
      <GlassPanel bodyClassName="flex flex-col items-center gap-3 px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-deep/70 text-faint">
          <LockKeyhole className="h-7 w-7" />
        </span>
        <h1 className="font-display text-lg font-semibold text-ink">No dashboard assigned yet</h1>
        <p className="max-w-md text-sm text-muted">
          Your role has not been given access to any dashboard. Ask your Super Admin or Company Admin to grant one in Role Management.
        </p>
      </GlassPanel>
    );
  }

  const current = granted.find((d) => d.value === params.get('view')) || granted[0];
  const { Component } = current;

  return (
    <div className="space-y-5">
      {granted.length > 1 && (
        <Tabs
          tabs={granted}
          value={current.value}
          onChange={(v) => setParams({ view: v }, { replace: true })}
          layoutId="dashboard-tabs"
        />
      )}
      {/* Keyed so switching dashboards replays the assemble animation */}
      <Component key={current.value} />
    </div>
  );
}
