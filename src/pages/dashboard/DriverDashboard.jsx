import { Link } from 'react-router-dom';
import { BellRing, CalendarCheck, CheckCircle2, IdCard, Navigation, Trophy, UserX } from 'lucide-react';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import Button from '../../components/ui/Button';
import { EmptyState } from './components/DashboardLists';
import { DashboardHeader, KpiRow, LoadError, TripList, at } from './components/DashboardShell';
import dashboardService from '../../services/dashboardService';
import useLiveData from '../../hooks/useLiveData';
import useAuth from '../../hooks/useAuth';
import { daysUntil, formatDate } from '../../utils/format';

// Driver dashboard (permission: dashboard.driver) – the driver's own trips only.
export default function DriverDashboard() {
  const { hasPermission } = useAuth();
  const live = useLiveData(dashboardService.driver, { entities: ['trips', 'expenses'], errorMessage: 'Failed to load your trips' });
  const d = live.data;

  if (d && !d.linked) {
    return (
      <div className="space-y-6">
        <DashboardHeader eyebrow="My driving" title="Driver dashboard" subtitle="Your trips and schedule" live={live} />
        <GlassPanel bodyClassName="p-0">
          <EmptyState
            icon={UserX}
            title="No driver profile linked"
            text="Your account isn't linked to a driver record yet. Ask a fleet administrator to register you as a driver."
          />
        </GlassPanel>
      </div>
    );
  }

  const k = d?.kpis;
  const cards = [
    { label: 'Waiting for you', value: k?.pendingAcceptance ?? 0, icon: BellRing, accent: 'amber', description: 'Assigned trips to accept' },
    { label: 'On the road', value: k?.active ?? 0, icon: Navigation, accent: 'teal', description: 'In progress or paused' },
    { label: 'Upcoming', value: k?.upcoming ?? 0, icon: CalendarCheck, accent: 'indigo', description: 'Accepted, not started' },
    { label: 'Completed today', value: k?.completedToday ?? 0, icon: CheckCircle2, accent: 'green', description: 'Finished since midnight' },
    { label: 'Completed in total', value: k?.completedTotal ?? 0, icon: Trophy, accent: 'sky', description: 'All your finished trips' },
  ];
  const licenceDays = d ? daysUntil(d.driver.licenseExpiryDate) : null;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="My driving"
        title={d ? `Hello, ${d.driver.fullName.split(' ')[0]}` : 'Driver dashboard'}
        subtitle="Your trips and schedule"
        live={live}
      />
      <LoadError live={live} />
      <KpiRow cards={cards} loading={live.loading} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ShardPanel index={6} delay={at(6)} cols={3} rows={2} className="lg:col-span-7">
          <GlassPanel
            title="Needs your response"
            subtitle="Accept or decline in My Trips"
            icon={BellRing}
            iconColor="text-amber-300"
            bodyClassName="p-0"
            action={
              hasPermission('trips.viewOwn') && (
                <Link to="/trips/driver">
                  <Button size="sm" variant="secondary">
                    Open My Trips
                  </Button>
                </Link>
              )
            }
          >
            <TripList trips={d?.activeTrip ? [d.activeTrip, ...d.pending] : d?.pending} showDriver={false} emptyTitle="You're all caught up" emptyText="New trip assignments will appear here." />
          </GlassPanel>
        </ShardPanel>
        <div className="space-y-4 lg:col-span-5">
          <ShardPanel index={7} delay={at(7)} cols={3} rows={2}>
            <GlassPanel title="Upcoming trips" subtitle="Accepted and scheduled" icon={CalendarCheck} bodyClassName="p-0">
              <TripList trips={d?.upcoming} showDriver={false} emptyTitle="No upcoming trips" emptyText="Trips you accept will be listed here." />
            </GlassPanel>
          </ShardPanel>
          {d && (
            <ShardPanel index={8} delay={at(8)} cols={2} rows={1}>
              <GlassPanel title="Driving licence" icon={IdCard} iconColor={licenceDays < 30 ? 'text-amber-300' : 'text-accent'}>
                <p className="text-sm text-ink">{d.driver.licenseNumber}</p>
                <p className={`mt-1 text-xs ${licenceDays < 0 ? 'text-red-300' : licenceDays < 30 ? 'text-amber-300' : 'text-muted'}`}>
                  {licenceDays < 0 ? 'Expired' : 'Valid until'} {formatDate(d.driver.licenseExpiryDate)}
                  {licenceDays >= 0 && ` · ${licenceDays} days left`}
                </p>
              </GlassPanel>
            </ShardPanel>
          )}
        </div>
      </div>
    </div>
  );
}
