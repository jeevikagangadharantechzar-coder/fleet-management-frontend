import { motion } from 'motion/react';
import { Activity, KeyRound, Route, ShieldAlert, UserCheck, Users } from 'lucide-react';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import Badge from '../../components/ui/Badge';
import { ActivityTimeline, EmptyState } from './components/DashboardLists';
import { DashboardHeader, KpiRow, LoadError, at } from './components/DashboardShell';
import dashboardService from '../../services/dashboardService';
import useLiveData from '../../hooks/useLiveData';
import { staggerContainer, tableRowEnter } from '../../utils/motion';
import { tripStatusMeta } from '../../utils/constants';

// Administration dashboard (permission: dashboard.admin). All figures live from the API.
export default function AdminDashboard() {
  const live = useLiveData(dashboardService.admin, { entities: ['users', 'roles', 'trips'], errorMessage: 'Failed to load the administration dashboard' });
  const d = live.data;

  const cards = [
    { label: 'Total users', value: d?.users.total ?? 0, icon: Users, accent: 'sky', description: d ? `${d.users.active} active · ${d.users.inactive} inactive` : '' },
    { label: 'Roles', value: d?.roles.total ?? 0, icon: KeyRound, accent: 'indigo', description: d ? `${d.roles.custom} custom` : '' },
    {
      label: 'Roles without access',
      value: d?.roles.withoutPermissions ?? 0,
      icon: ShieldAlert,
      accent: 'amber',
      description: 'Roles with no permissions granted yet',
    },
    { label: 'Total trips', value: d?.trips.total ?? 0, icon: Route, accent: 'teal', description: d ? `${d.trips.active} active right now` : '' },
    { label: 'Pending approvals', value: d?.trips.pendingApproval ?? 0, icon: UserCheck, accent: 'red', description: 'Trips waiting for a manager' },
    { label: 'Active users', value: d?.users.active ?? 0, icon: Activity, accent: 'green', description: 'Accounts that can sign in' },
  ];
  const statusRows = d ? Object.entries(d.trips.byStatus).sort((a, b) => b[1] - a[1]) : [];

  return (
    <div className="space-y-6">
      <DashboardHeader eyebrow="Administration" title="Administration dashboard" subtitle="Users, roles, access and trip activity" live={live} />
      <LoadError live={live} />
      <KpiRow cards={cards} loading={live.loading} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ShardPanel index={7} delay={at(7)} cols={3} rows={2} className="lg:col-span-4">
          <GlassPanel title="Users by role" subtitle="Live from user accounts" icon={KeyRound} bodyClassName="p-0">
            {d && d.roles.list.length ? (
              <motion.ul variants={staggerContainer} custom={{ stagger: 0.05 }} initial="hidden" animate="show" className="divide-y divide-line">
                {d.roles.list.map((r) => (
                  <motion.li key={r.key} variants={tableRowEnter} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{r.name}</p>
                      <p className="text-xs text-faint">{r.key === 'super_admin' ? 'All permissions' : `${r.permissions} permission${r.permissions === 1 ? '' : 's'}`}</p>
                    </div>
                    <Badge color={r.users ? 'blue' : 'gray'}>{r.users} user{r.users === 1 ? '' : 's'}</Badge>
                  </motion.li>
                ))}
              </motion.ul>
            ) : (
              <EmptyState icon={KeyRound} title="No roles" text="Roles appear here once created." />
            )}
          </GlassPanel>
        </ShardPanel>

        <ShardPanel index={8} delay={at(8)} cols={3} rows={2} className="lg:col-span-4">
          <GlassPanel title="Trips by status" subtitle="Every trip in the system" icon={Route} bodyClassName="p-0">
            {statusRows.length ? (
              <motion.ul variants={staggerContainer} custom={{ stagger: 0.05 }} initial="hidden" animate="show" className="divide-y divide-line">
                {statusRows.map(([status, count]) => {
                  const meta = tripStatusMeta(status);
                  return (
                    <motion.li key={status} variants={tableRowEnter} className="flex items-center justify-between px-5 py-3">
                      <Badge color={meta.badge} dot>
                        {meta.label}
                      </Badge>
                      <span className="font-display text-sm font-semibold text-ink">{count}</span>
                    </motion.li>
                  );
                })}
              </motion.ul>
            ) : (
              <EmptyState icon={Route} title="No trips yet" text="Trip counts by status will appear once trips are created." />
            )}
          </GlassPanel>
        </ShardPanel>

        <ShardPanel index={9} delay={at(9)} cols={2} rows={3} className="lg:col-span-4">
          <GlassPanel title="Recent system activity" subtitle="Sign-ins and account changes" icon={Activity} bodyClassName="p-0">
            <ActivityTimeline events={d ? d.recentActivity : []} />
          </GlassPanel>
        </ShardPanel>
      </div>
    </div>
  );
}
