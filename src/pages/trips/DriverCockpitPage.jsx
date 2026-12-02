import { useState } from 'react';
import { CheckCircle, Clock, Gauge, History, MapPin, Navigation, Pause, Play, Receipt, Send, Truck, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { EmptyState } from '../dashboard/components/DashboardLists';
import tripService from '../../services/tripService';
import { getErrorMessage } from '../../services/api';
import useLiveData from '../../hooks/useLiveData';
import useAuth from '../../hooks/useAuth';
import { tripStatusMeta } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import TripStatusActionModal from './TripStatusActionModal';
import TripExpenseModal from './TripExpenseModal';
import JourneyUpdateModal from './JourneyUpdateModal';
import { TripLink } from '../../components/records/RecordViewer';

/*
 * Driver cockpit (mobile-first). Only the driver's OWN trips (the API enforces it).
 * Refreshes every 20 s so new assignments appear without reloading.
 */
const ON_ROAD = ['In Progress', 'Paused'];
const HISTORY = ['Completed', 'Closed', 'Cancelled', 'Rejected'];

export default function DriverCockpitPage() {
  const { hasPermission } = useAuth();
  const live = useLiveData(() => tripService.getMyTrips(), { entities: ['trips', 'expenses'], errorMessage: 'Failed to load your trips' });
  const trips = live.data || [];
  const [action, setAction] = useState({ trip: null, action: null });
  const [expenseTrip, setExpenseTrip] = useState(null);
  const [journeyTrip, setJourneyTrip] = useState(null);
  const [busy, setBusy] = useState(null);

  const active = trips.find((t) => ON_ROAD.includes(t.status));
  const pending = trips.filter((t) => t.status === 'Assigned');
  const upcoming = trips.filter((t) => t.status === 'Accepted').sort((a, b) => new Date(a.scheduledStartTime) - new Date(b.scheduledStartTime));
  const history = trips.filter((t) => HISTORY.includes(t.status));

  const accept = async (t) => {
    setBusy(t._id);
    try {
      await tripService.acceptTrip(t._id);
      toast.success(`Trip ${t.tripNumber} accepted`);
      live.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const open = (trip, a) => setAction({ trip, action: a });

  return (
    <div className="space-y-5">
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader eyebrow="My trips" title="Driver cockpit" subtitle="Accept trips, drive, update your journey and submit expenses." />
      </ShardPanel>

      {live.loading && !live.data && (
        <div className="flex justify-center py-16">
          <Spinner label="Loading your trips..." />
        </div>
      )}
      {live.error && !live.data && (
        <GlassPanel bodyClassName="p-0">
          <EmptyState icon={XCircle} title="Couldn't load your trips" text={live.error} />
        </GlassPanel>
      )}

      {/* Active trip */}
      {active && (
        <ShardPanel index={1} delay={0.1} cols={3} rows={2}>
          <GlassPanel title={`${active.tripNumber} · ${active.tripTitle}`} subtitle="Trip on the road" icon={Navigation} iconColor="text-teal-300" action={<StatusBadge status={active.status} />}>
            <TripFacts trip={active} />
            {active.events?.length > 0 && (
              <p className="mt-3 rounded-xl border border-line bg-white/[0.02] px-3 py-2 text-xs text-muted">
                Last update: {active.events[active.events.length - 1].location || active.events[active.events.length - 1].message} · {formatDate(active.events[active.events.length - 1].at, true)}
              </p>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {active.status === 'In Progress' && hasPermission('trips.pause') && (
                <Button size="lg" variant="secondary" icon={Pause} onClick={() => open(active, 'pause')}>
                  Pause
                </Button>
              )}
              {active.status === 'Paused' && hasPermission('trips.pause') && (
                <Button size="lg" icon={Play} onClick={() => open(active, 'resume')}>
                  Resume
                </Button>
              )}
              {hasPermission('trips.start') && (
                <Button size="lg" variant="secondary" icon={Send} onClick={() => setJourneyTrip(active)}>
                  Journey update
                </Button>
              )}
              {hasPermission('expenses.submit') && (
                <Button size="lg" variant="secondary" icon={Receipt} onClick={() => setExpenseTrip(active)}>
                  Add expense
                </Button>
              )}
              {hasPermission('trips.complete') && (
                <Button size="lg" icon={CheckCircle} className="col-span-2" onClick={() => open(active, 'complete')}>
                  Complete trip
                </Button>
              )}
            </div>
          </GlassPanel>
        </ShardPanel>
      )}

      {/* Waiting for acceptance */}
      {live.data && (
        <ShardPanel index={2} delay={0.15} cols={3} rows={2}>
          <GlassPanel title="Waiting for your response" subtitle={`${pending.length} assigned`} icon={Clock} iconColor="text-amber-300" bodyClassName="p-0">
            {pending.length ? (
              <ul className="divide-y divide-line">
                {pending.map((t) => (
                  <li key={t._id} className="space-y-3 px-5 py-4">
                    <TripFacts trip={t} compact />
                    {hasPermission('trips.accept') && (
                      <div className="grid grid-cols-2 gap-2 sm:flex">
                        <Button size="lg" icon={CheckCircle} loading={busy === t._id} onClick={() => accept(t)}>
                          Accept
                        </Button>
                        <Button size="lg" variant="secondary" icon={XCircle} onClick={() => open(t, 'driver_reject')}>
                          Decline
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={CheckCircle} title="Nothing waiting" text="New assignments appear here automatically." />
            )}
          </GlassPanel>
        </ShardPanel>
      )}

      {/* Accepted, not started */}
      {upcoming.length > 0 && (
        <ShardPanel index={3} delay={0.2} cols={3} rows={2}>
          <GlassPanel title="Upcoming trips" subtitle="Accepted – start when you leave" icon={Truck} bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {upcoming.map((t) => (
                <li key={t._id} className="space-y-3 px-5 py-4">
                  <TripFacts trip={t} compact />
                  {hasPermission('trips.start') && (
                    <Button size="lg" icon={Play} className="w-full sm:w-auto" disabled={!!active} onClick={() => open(t, 'start')}>
                      {active ? 'Finish your active trip first' : 'Start trip'}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </GlassPanel>
        </ShardPanel>
      )}

      {/* History */}
      {live.data && (
        <ShardPanel index={4} delay={0.25} cols={4} rows={2}>
          <GlassPanel title="Trip history" subtitle="Completed, closed and cancelled" icon={History} bodyClassName="p-0">
            {history.length ? (
              <ul className="divide-y divide-line">
                {history.map((t) => (
                  <li key={t._id} className="flex items-start justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        <TripLink trip={t} /> · {t.pickupLocation} → {t.destination}
                      </p>
                      <p className="text-xs text-faint">
                        {formatDate(t.actualEndTime || t.scheduledStartTime, true)}
                        {t.totalDistance ? ` · ${t.totalDistance} km` : ''}
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={History} title="No finished trips yet" text="Completed trips will be listed here." />
            )}
          </GlassPanel>
        </ShardPanel>
      )}

      <TripStatusActionModal trip={action.trip} action={action.action} isOpen={!!action.trip} onClose={() => setAction({ trip: null, action: null })} onSuccess={live.reload} />
      <TripExpenseModal trip={expenseTrip} isOpen={!!expenseTrip} onClose={() => setExpenseTrip(null)} onSuccess={live.reload} />
      <JourneyUpdateModal trip={journeyTrip} open={!!journeyTrip} onClose={() => setJourneyTrip(null)} onSaved={live.reload} />
    </div>
  );
}

function StatusBadge({ status }) {
  const meta = tripStatusMeta(status);
  return (
    <Badge color={meta.badge} dot>
      {meta.label}
    </Badge>
  );
}

function TripFacts({ trip, compact = false }) {
  return (
    <div className="space-y-2 text-sm">
      {compact && (
        <p className="font-medium text-ink">
          <TripLink trip={trip} /> · {trip.tripTitle}
        </p>
      )}
      <p className="flex items-start gap-2 text-ink">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <span>
          {trip.pickupLocation} <span className="text-faint">→</span> {trip.destination}
        </span>
      </p>
      <p className="flex items-center gap-2 text-muted">
        <Clock className="h-4 w-4 shrink-0" />
        {formatDate(trip.scheduledStartTime, true)} – {formatDate(trip.expectedEndTime, true)}
      </p>
      {trip.vehicle && (
        <p className="flex items-center gap-2 text-muted">
          <Truck className="h-4 w-4 shrink-0" />
          {trip.vehicle.registrationNumber} · {trip.vehicle.name}
        </p>
      )}
      {trip.startingOdometer != null && (
        <p className="flex items-center gap-2 text-muted">
          <Gauge className="h-4 w-4 shrink-0" />
          Started at {trip.startingOdometer} km
        </p>
      )}
      {!compact && trip.tripNotes && <p className="rounded-xl border border-line bg-white/[0.02] px-3 py-2 text-xs text-muted">Instructions: {trip.tripNotes}</p>}
      {compact && (trip.purpose || trip.tripNotes) && <p className="text-xs text-muted">{trip.tripNotes || trip.purpose}</p>}
    </div>
  );
}
