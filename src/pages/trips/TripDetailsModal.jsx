import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Clock, ExternalLink, Gauge, MapPin, Phone, Receipt, Route, ShieldAlert, Truck, UserRound } from 'lucide-react';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import tripService from '../../services/tripService';
import { expenseService } from '../../services/fleetService';
import useAuth from '../../hooks/useAuth';
import { money } from '../../hooks/useSettings';
import { EXPENSE_STATUS_META, tripStatusMeta } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import { mapUrl } from '../../utils/geo';

/*
 * Trip details: route, people, odometer proof, phone locations, expenses and activity.
 * Loads the full trip (the list row only has a summary) and the trip's expenses.
 */
export default function TripDetailsModal({ trip: row, isOpen, onClose }) {
  const { hasPermission } = useAuth();
  const [trip, setTrip] = useState(row);
  const [expenses, setExpenses] = useState(null);
  const canSeeExpenses = hasPermission('expenses.view', 'expenses.submit');

  useEffect(() => {
    if (!isOpen || !row?._id) return undefined;
    let alive = true;
    setTrip(row);
    setExpenses(null);
    tripService
      .getTripById(row._id)
      .then((t) => alive && t && setTrip(t))
      .catch(() => {});
    if (canSeeExpenses) {
      expenseService
        .list({ trip: row._id, limit: 100 })
        .then((res) => alive && setExpenses(res.data || []))
        .catch(() => alive && setExpenses([]));
    }
    return () => {
      alive = false;
    };
  }, [isOpen, row, canSeeExpenses]);

  if (!isOpen || !trip) return null;
  const status = tripStatusMeta(trip.status);

  return (
    <MotionModal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={trip.tripNumber}
      subtitle={trip.tripTitle}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Summary */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge color={status.badge} dot>
            {status.label}
          </Badge>
          {trip.tripType && <Badge color="gray">{trip.tripType}</Badge>}
          {trip.approvalStatus && !['Not Required', 'Approved'].includes(trip.approvalStatus) && <Badge color="yellow">Approval: {trip.approvalStatus}</Badge>}
          <span className="ml-auto text-xs text-muted">
            {formatDate(trip.scheduledStartTime, true)} – {formatDate(trip.expectedEndTime, true)}
          </span>
        </div>

        <RouteCard trip={trip} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PersonCard icon={Truck} title="Vehicle" empty="No vehicle assigned">
            {trip.vehicle && (
              <>
                <p className="font-semibold text-ink">{trip.vehicle.registrationNumber}</p>
                <p className="text-muted">
                  {[trip.vehicle.name, trip.vehicle.type].filter(Boolean).join(' · ')}
                </p>
                {trip.vehicle.fuelEfficiencyKmpl ? <p className="text-faint">Normal mileage {trip.vehicle.fuelEfficiencyKmpl} km/L</p> : null}
              </>
            )}
          </PersonCard>
          <PersonCard icon={UserRound} title="Driver" empty="No driver assigned">
            {trip.driver && (
              <>
                <p className="font-semibold text-ink">{trip.driver.fullName || trip.driver.user?.name}</p>
                {(trip.driver.phone || trip.driver.user?.phone) && (
                  <p className="flex items-center gap-1 text-muted">
                    <Phone className="h-3 w-3" /> {trip.driver.phone || trip.driver.user?.phone}
                  </p>
                )}
                {trip.driver.licenseNumber && <p className="text-faint">Licence {trip.driver.licenseNumber}</p>}
              </>
            )}
          </PersonCard>
        </div>

        <OdometerSection trip={trip} />
        <LocationsSection trip={trip} />
        {canSeeExpenses && <ExpensesSection expenses={expenses} onOpen={onClose} />}
        <ActivitySection history={trip.statusHistory} />
      </div>
    </MotionModal>
  );
}

// ------------------------------------------------------------------ building blocks
function Section({ icon: Icon, title, aside, children }) {
  return (
    <section className="rounded-2xl border border-line bg-white/[0.02] p-4">
      <header className="mb-3 flex items-center gap-2">
        <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {aside && <div className="ml-auto text-xs text-muted">{aside}</div>}
      </header>
      {children}
    </section>
  );
}

function PersonCard({ icon, title, empty, children }) {
  return (
    <Section icon={icon} title={title}>
      <div className="space-y-0.5 text-sm">{children || <p className="text-faint italic">{empty}</p>}</div>
    </Section>
  );
}

// Pickup → stops → destination, plus the customer
function RouteCard({ trip }) {
  const stops = [...(trip.stops || [])].sort((a, b) => (a.stopOrder || 0) - (b.stopOrder || 0));
  const points = [{ label: 'Pickup', place: trip.pickupLocation }, ...stops.map((s, i) => ({ label: `Stop ${i + 1}`, place: s.location })), { label: 'Destination', place: trip.destination }];
  return (
    <Section icon={Route} title="Route" aside={trip.customerName && `${trip.customerName}${trip.customerPhone ? ` · ${trip.customerPhone}` : ''}`}>
      <ol className="relative space-y-3 pl-5">
        <span className="absolute top-2 bottom-2 left-[5px] w-px bg-line-strong" aria-hidden="true" />
        {points.map((p, i) => (
          <li key={i} className="relative">
            <span className={`absolute top-1.5 -left-5 h-[11px] w-[11px] rounded-full border-2 ${i === 0 ? 'border-accent bg-accent' : i === points.length - 1 ? 'border-emerald-400 bg-emerald-400' : 'border-line-strong bg-surface'}`} aria-hidden="true" />
            <p className="text-[11px] tracking-wide text-faint uppercase">{p.label}</p>
            <p className="text-sm text-ink">{p.place || '—'}</p>
          </li>
        ))}
      </ol>
      {trip.purpose && <p className="mt-3 border-t border-line pt-3 text-xs text-muted">Purpose: {trip.purpose}</p>}
    </Section>
  );
}

function OdometerSection({ trip }) {
  const started = trip.startingOdometer !== undefined && trip.startingOdometer !== null;
  if (!started) return null;
  const finished = trip.endingOdometer !== undefined && trip.endingOdometer !== null;
  return (
    <Section icon={Gauge} title="Odometer">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Start" value={`${trip.startingOdometer.toLocaleString('en-IN')} km`} />
        <Stat label="End" value={finished ? `${trip.endingOdometer.toLocaleString('en-IN')} km` : '—'} />
        <Stat label="Distance" value={finished ? `${(trip.totalDistance || 0).toLocaleString('en-IN')} km` : 'On the way'} highlight />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <OdometerPhoto trip={trip} which="start" has={!!trip.startOdometerPhoto} />
        {finished && <OdometerPhoto trip={trip} which="end" has={!!trip.endOdometerPhoto} />}
      </div>
    </Section>
  );
}

function Stat({ label, value, highlight }) {
  return (
    <div className="rounded-xl border border-line bg-white/[0.02] px-3 py-2">
      <p className="text-[11px] tracking-wide text-faint uppercase">{label}</p>
      <p className={`mt-0.5 font-display text-lg font-semibold ${highlight ? 'text-emerald-300' : 'text-ink'}`}>{value}</p>
    </div>
  );
}

// Private photo: loaded with the auth header, shown from an object URL
function OdometerPhoto({ trip, which, has }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!has) return undefined;
    let objectUrl;
    let alive = true;
    setFailed(false);
    tripService
      .odometerPhotoBlob(trip._id, which)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (alive) setUrl(objectUrl);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [trip._id, which, has]);

  const caption = which === 'start' ? 'Start photo' : 'End photo';
  return (
    <figure>
      <div className="aspect-[4/3] overflow-hidden rounded-xl border border-line bg-black/20">
        {!has || failed ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-xs text-amber-300">
            <Camera className="h-5 w-5" aria-hidden="true" />
            {failed ? 'Photo could not be loaded' : 'No photo taken'}
          </div>
        ) : url ? (
          <a href={url} target="_blank" rel="noreferrer" title="Open full size">
            <img src={url} alt={`Odometer ${caption.toLowerCase()}`} className="h-full w-full object-cover transition-transform hover:scale-[1.03]" />
          </a>
        ) : (
          <div className="h-full animate-pulse bg-white/[0.04]" />
        )}
      </div>
      <figcaption className="mt-1.5 text-xs text-muted">{caption}</figcaption>
    </figure>
  );
}

function LocationsSection({ trip }) {
  const points = [
    trip.startGeo && { label: 'Trip start', geo: trip.startGeo },
    ...(trip.events || []).filter((ev) => ev.geo).map((ev) => ({ label: 'Journey update', note: ev.message || ev.location, geo: ev.geo })),
    trip.endGeo && { label: 'Trip end', geo: trip.endGeo },
  ].filter(Boolean);
  if (!trip.actualStartTime && !points.length) return null;

  return (
    <Section icon={MapPin} title="Phone locations" aside={points.length ? `${points.length} recorded` : null}>
      {points.length ? (
        <ul className="divide-y divide-line">
          {points.map((p, i) => (
            <li key={i} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <span className={`h-2 w-2 shrink-0 rounded-full ${p.label === 'Trip start' ? 'bg-accent' : p.label === 'Trip end' ? 'bg-emerald-400' : 'bg-slate-400'}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{p.geo.place || 'Finding place name…'}</p>
                <p className="truncate text-xs text-muted">
                  {p.label}
                  {p.note ? ` · ${p.note}` : ''}
                </p>
              </div>
              <span className="shrink-0 text-right text-xs text-faint">{formatDate(p.geo.capturedAt, true)}</span>
              <a href={mapUrl(p.geo)} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-white/[0.06] hover:text-accent" aria-label={`Open ${p.label} on the map`} title="Open on map">
                <ExternalLink className="h-4 w-4" />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-amber-300">No phone location was shared on this trip.</p>
      )}
    </Section>
  );
}

function ExpensesSection({ expenses, onOpen }) {
  const counted = (expenses || []).filter((e) => e.status !== 'Rejected');
  const total = counted.reduce((s, e) => s + (e.amount || 0), 0);
  const flagged = (expenses || []).filter((e) => e.flagCount > 0).length;

  return (
    <Section
      icon={Receipt}
      title="Expenses"
      aside={
        expenses?.length ? (
          <span className="flex items-center gap-2">
            {flagged > 0 && (
              <span className="inline-flex items-center gap-1 text-red-300">
                <ShieldAlert className="h-3.5 w-3.5" /> {flagged} flagged
              </span>
            )}
            <span className="font-semibold text-ink">{money(total)}</span>
          </span>
        ) : null
      }
    >
      {expenses === null ? (
        <div className="h-12 animate-pulse rounded-xl bg-white/[0.04]" />
      ) : expenses.length ? (
        <ul className="divide-y divide-line">
          {expenses.map((e) => {
            const m = EXPENSE_STATUS_META[e.status] || { label: e.status, badge: 'gray' };
            return (
              <li key={e._id}>
                <Link to={`/expenses?open=${e._id}`} onClick={onOpen} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/[0.04]">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                      {e.category}
                      {e.fuelLitres ? <span className="text-xs font-normal text-muted">· {e.fuelLitres} L</span> : null}
                      {e.flagCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-red-500/15 px-1.5 text-[10px] font-semibold text-red-300" title="Red flags">
                          <ShieldAlert className="h-3 w-3" /> {e.flagCount}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-faint">
                      {e.expenseNumber} · {formatDate(e.expenseDate)}
                    </p>
                  </div>
                  <Badge color={m.badge}>{m.label}</Badge>
                  <span className="w-28 text-right">
                    <span className={`block text-sm font-semibold ${e.status === 'Rejected' ? 'text-faint line-through' : 'text-ink'}`}>{money(e.amount, e.currency)}</span>
                    {e.originalCurrency && <span className="block text-[11px] text-muted">{money(e.originalAmount, e.originalCurrency)}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-faint italic">No expenses recorded for this trip.</p>
      )}
    </Section>
  );
}

// "DRIVER_ACCEPTED" -> "Driver accepted"
const humanize = (s) => String(s || '').toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function ActivitySection({ history }) {
  const items = [...(history || [])].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  if (!items.length) return null;
  return (
    <Section icon={Clock} title="Activity" aside={`${items.length} event${items.length === 1 ? '' : 's'}`}>
      <ol className="relative space-y-3 pl-5">
        <span className="absolute top-2 bottom-2 left-[3px] w-px bg-line" aria-hidden="true" />
        {items.map((h, i) => (
          <li key={i} className="relative">
            <span className={`absolute top-1.5 -left-5 h-[7px] w-[7px] rounded-full ${i === 0 ? 'bg-accent' : 'bg-slate-500'}`} aria-hidden="true" />
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-sm font-medium text-ink">{humanize(h.action)}</p>
              <p className="text-xs text-faint">
                {formatDate(h.timestamp, true)}
                {h.performedBy?.name ? ` · ${h.performedBy.name}` : ''}
              </p>
            </div>
            {h.details && <p className="text-xs text-muted">{h.details}</p>}
            {h.reason && <p className="text-xs text-amber-300">Reason: {h.reason}</p>}
          </li>
        ))}
      </ol>
    </Section>
  );
}
