import { useCallback, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, MapPin, RefreshCw, Truck, UserCheck } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import useLiveData from '../../hooks/useLiveData';
import tripService from '../../services/tripService';
import { tripStatusMeta } from '../../utils/constants';
import { formatTime } from '../../utils/format';
import { dayKey, endOfDayISO, fromKey, shiftDay, startOfDayISO } from '../../utils/dates';


export default function TripSchedulePage() {
  const [day, setDay] = useState(() => dayKey(new Date()));

  // Trips starting within the selected local day.
  const fetchDay = useCallback(() => tripService.getTripSchedule({ startDate: startOfDayISO(day), endDate: endOfDayISO(day) }), [day]);

  const { data, loading, refreshing, error, reload } = useLiveData(fetchDay, { entities: ['trips', 'vehicles', 'drivers'], errorMessage: 'Failed to load schedule', key: day });
  const trips = useMemo(() => data || [], [data]);
  const isToday = day === dayKey(new Date());
  const longDate = fromKey(day).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Trips"
          title="Trip Schedule"
          subtitle="Every trip planned to start on the selected day, with its vehicle and driver."
          actions={
            <Button variant="secondary" icon={RefreshCw} onClick={reload} loading={refreshing}>
              Refresh
            </Button>
          }
        />
      </ShardPanel>

      <ShardPanel index={1} delay={0.12} cols={4} rows={3}>
        <div className="glass-panel edge-light">
          {/* Day navigation */}
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" icon={ChevronLeft} onClick={() => setDay((d) => shiftDay(d, -1))} aria-label="Previous day" />
              <Button variant="secondary" size="sm" onClick={() => setDay(dayKey(new Date()))} disabled={isToday}>
                Today
              </Button>
              <Button variant="secondary" size="sm" icon={ChevronRight} onClick={() => setDay((d) => shiftDay(d, 1))} aria-label="Next day" />
              <label className="ml-1 flex items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-3 py-1.5">
                <Calendar className="h-4 w-4 text-accent" />
                <input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} className="bg-transparent text-sm text-ink focus:outline-none" aria-label="Schedule date" />
              </label>
            </div>
            <div className="text-sm text-muted">
              <span className="text-ink">{longDate}</span> · {trips.length} {trips.length === 1 ? 'trip' : 'trips'}
            </div>
          </div>

          {/* Timeline */}
          {loading ? (
            <Spinner className="py-16" label="Loading schedule…" />
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-16 text-sm text-muted">
              <p>{error}</p>
              <Button variant="secondary" size="sm" onClick={reload}>
                Retry
              </Button>
            </div>
          ) : trips.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">No trips scheduled for this day.</p>
          ) : (
            <ul className="divide-y divide-line">
              {trips.map((trip) => {
                const meta = tripStatusMeta(trip.status);
                return (
                  <li key={trip._id} className="flex flex-col gap-4 p-4 transition-colors hover:bg-white/[0.02] md:flex-row md:items-center md:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="min-w-[96px] rounded-xl border border-line bg-white/[0.03] p-3 text-center">
                        <Clock className="mx-auto mb-1 h-4 w-4 text-accent" />
                        <div className="text-sm font-semibold text-ink">{formatTime(trip.scheduledStartTime)}</div>
                        <div className="text-[10px] text-muted">until {formatTime(trip.expectedEndTime)}</div>
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink">{trip.tripNumber}</span>
                          <Badge variant={meta.badge}>{meta.label}</Badge>
                        </div>
                        {trip.tripTitle && <p className="text-sm text-ink/90">{trip.tripTitle}</p>}
                        <div className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
                          <MapPin className="h-4 w-4 shrink-0 text-accent" />
                          <span>{trip.pickupLocation}</span>
                          <span>→</span>
                          <span className="text-ink">{trip.destination}</span>
                        </div>
                        {trip.customerName && <p className="text-xs text-muted">Customer: {trip.customerName}</p>}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 text-xs sm:flex-row sm:items-center">
                      <div className="flex items-center gap-2 rounded-lg border border-line bg-white/[0.03] px-3 py-2">
                        <Truck className="h-4 w-4 text-accent" />
                        {trip.vehicle ? (
                          <div>
                            <div className="font-medium text-ink">{trip.vehicle.registrationNumber}</div>
                            <div className="text-[10px] text-muted">{[trip.vehicle.name, trip.vehicle.type].filter(Boolean).join(' · ')}</div>
                          </div>
                        ) : (
                          <span className="text-muted italic">No vehicle</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 rounded-lg border border-line bg-white/[0.03] px-3 py-2">
                        <UserCheck className="h-4 w-4 text-emerald-400" />
                        {trip.driver ? (
                          <div>
                            <div className="font-medium text-ink">{trip.driver.fullName}</div>
                            <div className="text-[10px] text-muted">{trip.driver.phone}</div>
                          </div>
                        ) : (
                          <span className="text-muted italic">No driver</span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </ShardPanel>
    </>
  );
}
