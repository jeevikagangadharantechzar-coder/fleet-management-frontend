import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, ClipboardList, Coins, Gauge, Wrench } from 'lucide-react';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import Badge from '../../components/ui/Badge';
import { EmptyState } from './components/DashboardLists';
import { DashboardHeader, KpiRow, LoadError, at } from './components/DashboardShell';
import dashboardService from '../../services/dashboardService';
import useLiveData from '../../hooks/useLiveData';
import { money } from '../../hooks/useSettings';
import { staggerContainer, tableRowEnter } from '../../utils/motion';
import { PRIORITY_META, WORK_ORDER_STATUS_META } from '../../utils/constants';

// Maintenance dashboard (permission: dashboard.maintenance).
export default function MaintenanceDashboard() {
  const live = useLiveData(dashboardService.maintenance, { entities: ['maintenance', 'vehicles', 'trips'], errorMessage: 'Failed to load the maintenance dashboard' });
  const d = live.data;
  const k = d?.kpis;
  const cards = [
    { label: 'New requests', value: k?.requested ?? 0, icon: ClipboardList, accent: 'amber', description: 'Waiting for inspection' },
    { label: 'In service', value: k?.inService ?? 0, icon: Wrench, accent: 'indigo', description: 'Vehicles off the road' },
    { label: 'Completed this month', value: k?.completedMonth ?? 0, icon: CheckCircle2, accent: 'green', description: k ? money(k.costMonth) : '' },
    { label: 'Service due', value: k?.serviceDue ?? 0, icon: Gauge, accent: 'red', description: k ? `${k.overdue} overdue` : '' },
  ];

  return (
    <div className="space-y-6">
      <DashboardHeader eyebrow="Maintenance" title="Maintenance dashboard" subtitle="Work orders and vehicles that need service" live={live} />
      <LoadError live={live} />
      <KpiRow cards={cards} loading={live.loading} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ShardPanel index={5} delay={at(5)} cols={4} rows={2} className="lg:col-span-7">
          <GlassPanel title="Open work orders" subtitle="Highest priority first" icon={Wrench} bodyClassName="p-0">
            {d?.queue.length ? (
              <motion.ul variants={staggerContainer} custom={{ stagger: 0.05 }} initial="hidden" animate="show" className="divide-y divide-line">
                {d.queue.map((w) => (
                  <motion.li key={w._id} variants={tableRowEnter}>
                    <Link to={`/maintenance?open=${w._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-white/[0.02]">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {w.woNumber} · {w.title}
                        </p>
                        <p className="text-xs text-faint">
                          {w.vehicle?.registrationNumber} · {w.maintenanceType}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <Badge color={PRIORITY_META[w.priority]?.badge}>{w.priority}</Badge>
                        <Badge color={WORK_ORDER_STATUS_META[w.status]?.badge} dot>
                          {WORK_ORDER_STATUS_META[w.status]?.label || w.status}
                        </Badge>
                      </div>
                    </Link>
                  </motion.li>
                ))}
              </motion.ul>
            ) : (
              <EmptyState icon={CheckCircle2} title="No open work orders" text="Requests from fleet managers and drivers appear here." />
            )}
          </GlassPanel>
        </ShardPanel>
        <ShardPanel index={6} delay={at(6)} cols={3} rows={2} className="lg:col-span-5">
          <GlassPanel title="Service due" subtitle="From odometer vs next-service threshold" icon={AlertTriangle} iconColor="text-amber-300" bodyClassName="p-0">
            {d?.serviceDue.length ? (
              <ul className="divide-y divide-line">
                {d.serviceDue.map((v) => (
                  <li key={v._id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-ink">{v.registrationNumber}</p>
                      <p className="text-xs text-faint">
                        {v.currentOdometer.toLocaleString('en-IN')} / {v.nextServiceKm.toLocaleString('en-IN')} km
                      </p>
                    </div>
                    <Badge color={v.overdue ? 'red' : 'yellow'} dot>
                      {v.overdue ? 'Overdue' : 'Due soon'}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Coins} title="Nothing due" text="Vehicles approaching their next service appear here." />
            )}
          </GlassPanel>
        </ShardPanel>
      </div>
    </div>
  );
}
