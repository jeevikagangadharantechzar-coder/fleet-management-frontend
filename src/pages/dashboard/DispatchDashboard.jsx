import { Link } from 'react-router-dom';
import { CalendarDays, CarFront, CircleDashed, Navigation, Plus, Route, UserRoundCheck } from 'lucide-react';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import Button from '../../components/ui/Button';
import { DashboardHeader, KpiRow, LoadError, TripList, at } from './components/DashboardShell';
import dashboardService from '../../services/dashboardService';
import useLiveData from '../../hooks/useLiveData';
import useAuth from '../../hooks/useAuth';

// Dispatch dashboard (permission: dashboard.dispatch). Refreshes every 30 s.
export default function DispatchDashboard() {
  const { hasPermission } = useAuth();
  const live = useLiveData(dashboardService.dispatch, { entities: ['trips', 'vehicles', 'drivers', 'maintenance'], errorMessage: 'Failed to load the dispatch dashboard' });
  const k = live.data?.kpis;

  const cards = [
    { label: 'Trips today', value: k?.tripsToday ?? 0, icon: CalendarDays, accent: 'sky', description: 'Scheduled to start today' },
    { label: 'Unassigned', value: k?.unassigned ?? 0, icon: CircleDashed, accent: 'amber', description: 'Need a vehicle or driver' },
    { label: 'Assigned', value: k?.assigned ?? 0, icon: Route, accent: 'indigo', description: 'Assigned or accepted' },
    { label: 'On the road', value: k?.onRoad ?? 0, icon: Navigation, accent: 'teal', description: 'In progress or paused' },
    { label: 'Free vehicles', value: k?.availableVehicles ?? 0, icon: CarFront, accent: 'green', description: 'Available for the rest of today' },
    { label: 'Free drivers', value: k?.availableDrivers ?? 0, icon: UserRoundCheck, accent: 'green', description: 'Available for the rest of today' },
  ];

  return (
    <div className="space-y-6">
      <DashboardHeader eyebrow="Dispatch" title="Dispatch dashboard" subtitle="Today's trips, assignments and free capacity" live={live} />
      <LoadError live={live} />
      <KpiRow cards={cards} loading={live.loading} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ShardPanel index={7} delay={at(7)} cols={4} rows={2} className="lg:col-span-7">
          <GlassPanel title="Today's schedule" subtitle="All trips starting today" icon={CalendarDays} bodyClassName="p-0">
            <TripList trips={live.data?.todaySchedule} emptyTitle="Nothing scheduled today" emptyText="Trips scheduled to start today will be listed here." />
          </GlassPanel>
        </ShardPanel>
        <ShardPanel index={8} delay={at(8)} cols={3} rows={2} className="lg:col-span-5">
          <GlassPanel
            title="Waiting for assignment"
            subtitle="Oldest first"
            icon={CircleDashed}
            iconColor="text-amber-300"
            bodyClassName="p-0"
            action={
              hasPermission('trips.create') && (
                <Link to="/trips/create">
                  <Button size="sm" icon={Plus}>
                    New trip
                  </Button>
                </Link>
              )
            }
          >
            <TripList trips={live.data?.unassigned} emptyTitle="All trips assigned" emptyText="Trips missing a vehicle or driver will appear here." />
          </GlassPanel>
        </ShardPanel>
      </div>
    </div>
  );
}
