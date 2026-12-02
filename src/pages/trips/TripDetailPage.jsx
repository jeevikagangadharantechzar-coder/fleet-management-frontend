import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Ban,
  CalendarClock,
  Camera,
  ExternalLink,
  ShieldAlert,
  CheckCircle,
  ClipboardCheck,
  Clock,
  FileText,
  Fuel,
  Gauge,
  History,
  IdCard,
  MapPin,
  MessageSquare,
  Paperclip,
  Pencil,
  Phone,
  Receipt,
  Repeat,
  Route,
  Timer,
  TriangleAlert,
  Truck,
  User,
  UserRoundCheck,
  XCircle,
} from 'lucide-react';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { ExpenseLink } from '../../components/records/RecordViewer';
import tripService from '../../services/tripService';
import { expenseService } from '../../services/fleetService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import useOnDataChanged from '../../hooks/useOnDataChanged';
import { EXPENSE_STATUS_META, tripStatusMeta } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/format';
import { money } from '../../hooks/useSettings';
import { mapUrl } from '../../utils/geo';
import TripAssignModal from './TripAssignModal';
import TripFormModal from './TripFormModal';
import TripExpenseModal from './TripExpenseModal';
import TripStatusActionModal from './TripStatusActionModal';

// Journey update types (driver app / JourneyUpdateModal)
const EVENT_META = {
  location: { label: 'Location update', icon: MapPin, color: 'text-sky-300' },
  note: { label: 'Trip note', icon: MessageSquare, color: 'text-slate-300' },
  delay: { label: 'Delay', icon: Timer, color: 'text-amber-300' },
  issue: { label: 'Issue / problem', icon: TriangleAlert, color: 'text-red-300' },
  fuel: { label: 'Fuel stop', icon: Fuel, color: 'text-teal-300' },
};

// Trip audit trail → readable label + dot colour
const HISTORY_META = {
  CREATED: ['Trip created', 'bg-slate-400'],
  APPROVED: ['Approved', 'bg-green-400'],
  REJECTED: ['Rejected', 'bg-red-400'],
  INITIAL_ASSIGNMENT: ['Assigned', 'bg-sky-400'],
  ASSIGNMENT: ['Vehicle & driver assigned', 'bg-sky-400'],
  REASSIGNMENT: ['Reassigned', 'bg-sky-400'],
  EDITED: ['Trip details edited', 'bg-slate-400'],
  DRIVER_ACCEPTED: ['Accepted by driver', 'bg-indigo-400'],
  DRIVER_DECLINED: ['Declined by driver', 'bg-red-400'],
  STARTED: ['Trip started', 'bg-teal-400'],
  PAUSED: ['Paused', 'bg-amber-400'],
  RESUMED: ['Resumed', 'bg-teal-400'],
  COMPLETED: ['Completed', 'bg-green-400'],
  REVIEWED: ['Reviewed & closed', 'bg-slate-400'],
  CANCELLED: ['Cancelled', 'bg-red-400'],
};
const historyMeta = (a = '') => HISTORY_META[a] || [a.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), 'bg-slate-400'];

// Private odometer photo: loaded with the auth header, shown from an object URL
function OdometerPhoto({ tripId, which, available, label }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!available) return undefined;
    let objectUrl;
    let alive = true;
    setFailed(false);
    tripService
      .odometerPhotoBlob(tripId, which)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (alive) setUrl(objectUrl);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [tripId, which, available]);

  return (
    <figure>
      <div className="aspect-[4/3] overflow-hidden rounded-xl border border-line bg-black/20">
        {!available || failed ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-xs text-amber-300">
            <Camera className="h-5 w-5" aria-hidden="true" />
            {failed ? 'Photo could not be loaded' : 'No photo taken'}
          </div>
        ) : url ? (
          <a href={url} target="_blank" rel="noreferrer" title="Open full size">
            <img src={url} alt={`Odometer ${which}`} className="h-full w-full object-cover transition-transform hover:scale-[1.03]" />
          </a>
        ) : (
          <div className="h-full animate-pulse bg-white/[0.04]" />
        )}
      </div>
      <figcaption className="mt-1.5 text-xs text-muted">{label}</figcaption>
    </figure>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right text-ink">{children ?? '—'}</dd>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, tone = 'text-accent' }) {
  return (
    <div className="glass-panel edge-light flex items-start gap-3 p-4">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-deep/70 ${tone}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</p>
        <p className="mt-0.5 truncate font-display text-lg font-semibold text-ink">{value}</p>
        {sub && <p className="truncate text-xs text-faint">{sub}</p>}
      </div>
    </div>
  );
}

/*
 * Full trip page (/trips/:id) — replaces the old "Trip Dossier" pop-up.
 * Everything about one trip: route & schedule, customer, vehicle, driver, odometer proof,
 * journey updates, recorded expenses, and the full history, plus the actions the user's role allows.
 */
export default function TripDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState(null);
  const [expenses, setExpenses] = useState({ items: [], loading: true, error: null });
  const [modal, setModal] = useState(null); // 'assign' | 'edit' | 'expense' | 'reject' | 'cancel'
  const [busy, setBusy] = useState(null);

  const canSeeExpenses = hasPermission('expenses.view', 'expenses.submit');

  const load = useCallback(async () => {
    try {
      setTrip(await tripService.getTripById(id));
      setError(null);
    } catch (err) {
      setError(err?.response?.status === 404 || err?.response?.status === 403 ? 'Trip not found, or you do not have access to it.' : getErrorMessage(err));
    }
    if (canSeeExpenses) {
      try {
        const r = await expenseService.list({ trip: id, limit: 100 });
        setExpenses({ items: r.data || [], loading: false, error: null });
      } catch {
        setExpenses({ items: [], loading: false, error: 'Could not load the expenses for this trip.' });
      }
    }
  }, [id, canSeeExpenses]);

  useEffect(() => {
    setTrip(null);
    load();
  }, [load]);

  // Live: journey updates, status changes and expenses appear without a refresh.
  useOnDataChanged(['trips', 'expenses'], load);

  if (error && !trip) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <PageHeader eyebrow="Trip" title="Trip not available" subtitle={error} />
        <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>
          Go back
        </Button>
      </div>
    );
  }
  if (!trip) return <Spinner className="py-24" label="Loading trip…" />;

  const meta = tripStatusMeta(trip.status);
  const s = trip.status;
  const pending = s === 'Pending Approval' || trip.approvalStatus === 'Pending';
  const finished = ['Completed', 'Closed', 'Cancelled', 'Rejected'].includes(s);
  const assignable = !pending && (s === 'Requested' || s === 'Assigned' || s === 'Accepted');
  const expensable = ['Accepted', 'In Progress', 'Paused', 'Completed'].includes(s);

  const act = async (key, fn, done) => {
    setBusy(key);
    try {
      await fn();
      toast.success(done);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const actions = [
    hasPermission('trips.approve') && pending && (
      <Button key="approve" icon={CheckCircle} loading={busy === 'approve'} onClick={() => act('approve', () => tripService.approveTrip(trip._id), `Trip ${trip.tripNumber} approved`)}>
        Approve
      </Button>
    ),
    hasPermission('trips.assign') && assignable && (
      <Button key="assign" variant={trip.vehicle ? 'secondary' : 'primary'} icon={trip.vehicle ? Repeat : UserRoundCheck} onClick={() => setModal('assign')}>
        {trip.vehicle ? 'Reassign' : 'Assign vehicle & driver'}
      </Button>
    ),
    hasPermission('trips.approve') && s === 'Completed' && (
      <Button key="review" icon={ClipboardCheck} loading={busy === 'review'} onClick={() => act('review', () => tripService.reviewTrip(trip._id, ''), `Trip ${trip.tripNumber} reviewed and closed`)}>
        Review & close
      </Button>
    ),
    hasPermission('expenses.submit') && expensable && (
      <Button key="expense" variant="secondary" icon={Receipt} onClick={() => setModal('expense')}>
        Add expense
      </Button>
    ),
    hasPermission('trips.edit') && !finished && (
      <Button key="edit" variant="secondary" icon={Pencil} onClick={() => setModal('edit')}>
        Edit
      </Button>
    ),
    hasPermission('trips.approve') && (pending || s === 'Requested') && (
      <Button key="reject" variant="danger" icon={Ban} onClick={() => setModal('reject')}>
        Reject
      </Button>
    ),
    hasPermission('trips.cancel') && !finished && (
      <Button key="cancel" variant="danger" icon={XCircle} onClick={() => setModal('cancel')}>
        Cancel trip
      </Button>
    ),
  ].filter(Boolean);

  const events = [...(trip.events || [])].sort((a, b) => new Date(b.at) - new Date(a.at));
  const history = [...(trip.statusHistory || []), ...(trip.assignmentHistory || []), ...(trip.approvalHistory || [])].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp),
  );
  const geoPoints = [
    trip.startGeo && { label: 'Trip start', geo: trip.startGeo },
    ...(trip.events || []).filter((ev) => ev.geo).map((ev) => ({ label: 'Journey update', note: ev.message || ev.location, geo: ev.geo })),
    trip.endGeo && { label: 'Trip end', geo: trip.endGeo },
  ].filter(Boolean);
  const flaggedCount = expenses.items.filter((e) => e.flagCount > 0).length;
  const counted = expenses.items.filter((e) => e.status !== 'Rejected');
  const expenseTotal = counted.reduce((sum, e) => sum + (e.amount || 0), 0);
  const distance = trip.totalDistance || (trip.endingOdometer != null && trip.startingOdometer != null ? trip.endingOdometer - trip.startingOdometer : null);

  return (
    <div className="space-y-6">
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow={`Trip ${trip.tripNumber}`}
          title={trip.tripTitle || `${trip.pickupLocation} → ${trip.destination}`}
          subtitle={`${trip.pickupLocation} → ${trip.destination}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Badge color={meta.badge} dot>
                {meta.label}
              </Badge>
              {trip.tripType && <Badge color="gray">{trip.tripType}</Badge>}
              {trip.approvalStatus && !['Not Required', 'Approved'].includes(trip.approvalStatus) && <Badge color="yellow">Approval: {trip.approvalStatus}</Badge>}
              <Button variant="secondary" size="sm" icon={ArrowLeft} onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/trips'))}>
                Back
              </Button>
            </div>
          }
        />
      </ShardPanel>

      {actions.length > 0 && (
        <ShardPanel index={1} delay={0.08} tiles={false}>
          <div className="glass-panel edge-light flex flex-wrap items-center gap-2 p-3">{actions}</div>
        </ShardPanel>
      )}

      {(trip.cancellationReason || trip.rejectionReason) && (
        <div className="rounded-2xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          <span className="font-semibold">{s === 'Cancelled' ? 'Cancelled' : 'Rejected'}:</span> {trip.cancellationReason || trip.rejectionReason}
        </div>
      )}

      {/* Key figures */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={CalendarClock} label="Scheduled start" value={formatDate(trip.scheduledStartTime, true)} sub={trip.actualStartTime ? `Started ${formatDate(trip.actualStartTime, true)}` : 'Not started yet'} />
        <Stat icon={Clock} label="Expected arrival" value={formatDate(trip.expectedEndTime, true)} sub={trip.actualEndTime ? `Finished ${formatDate(trip.actualEndTime, true)}` : null} tone="text-indigo-300" />
        <Stat icon={Route} label="Distance" value={distance != null ? `${distance} km` : '—'} sub={trip.startingOdometer != null ? `${trip.startingOdometer} → ${trip.endingOdometer ?? '…'} km` : 'Recorded when the trip ends'} tone="text-teal-300" />
        <Stat
          icon={Receipt}
          label="Trip expenses"
          value={canSeeExpenses ? formatCurrency(expenseTotal) : '—'}
          sub={canSeeExpenses ? `${expenses.items.length} recorded` : 'Visible to finance roles'}
          tone="text-amber-300"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* ------------------------------------------------ main column */}
        <div className="space-y-4 lg:col-span-8">
          <GlassPanel title="Route & trip details" icon={MapPin}>
            <div className="flex gap-4">
              <div className="flex flex-col items-center pt-1.5">
                <span className="h-3 w-3 rounded-full border-2 border-green-400" />
                <span className="my-1 w-px flex-1 bg-line-strong" />
                <MapPin className="h-4 w-4 text-red-400" />
              </div>
              <div className="flex-1 space-y-4">
                <div>
                  <p className="text-[11px] tracking-wide text-faint uppercase">Pickup</p>
                  <p className="text-sm text-ink">{trip.pickupLocation}</p>
                </div>
                {[...(trip.stops || [])]
                  .sort((a, b) => (a.stopOrder || 0) - (b.stopOrder || 0))
                  .map((st, i) => (
                    <div key={st._id || i}>
                      <p className="text-[11px] tracking-wide text-faint uppercase">Stop {i + 1}</p>
                      <p className="text-sm text-ink">{st.location || '—'}</p>
                    </div>
                  ))}
                <div>
                  <p className="text-[11px] tracking-wide text-faint uppercase">Destination</p>
                  <p className="text-sm text-ink">{trip.destination}</p>
                </div>
              </div>
              <a
                className="self-start rounded-xl border border-line px-3 py-1.5 text-xs text-sky-200 transition-colors hover:bg-accent/10"
                href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(trip.pickupLocation)}&destination=${encodeURIComponent(trip.destination)}`}
                target="_blank"
                rel="noreferrer"
              >
                Open in Maps
              </a>
            </div>
            <dl className="mt-4 divide-y divide-line border-t border-line">
              <Row label="Purpose">{trip.purpose}</Row>
              <Row label="Trip type">{trip.tripType}</Row>
              <Row label="Passengers">{trip.passengerCount}</Row>
              {trip.cargoDescription && <Row label="Cargo">{trip.cargoDescription}</Row>}
              {trip.tripNotes && <Row label="Notes">{trip.tripNotes}</Row>}
              {trip.reviewNotes && <Row label="Review notes">{trip.reviewNotes}</Row>}
            </dl>
          </GlassPanel>

          <GlassPanel title="Journey updates" subtitle="Sent by the driver while the trip is on the road" icon={Route} iconColor="text-sky-300" bodyClassName="p-0">
            {events.length ? (
              <ul className="divide-y divide-line">
                {events.map((ev, i) => {
                  const m = EVENT_META[ev.eventType] || EVENT_META.note;
                  const Icon = m.icon;
                  return (
                    <li key={ev._id || i} className="flex items-start gap-3 px-5 py-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-deep/70">
                        <Icon className={`h-4 w-4 ${m.color}`} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-medium ${m.color}`}>{m.label}</p>
                        {ev.location && <p className="text-sm text-ink">{ev.location}</p>}
                        {ev.message && <p className="text-sm text-muted">{ev.message}</p>}
                        {ev.fuelLitres ? <p className="text-xs text-muted">{ev.fuelLitres} L</p> : null}
                        {ev.geo && (
                          <a href={mapUrl(ev.geo)} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-xs text-sky-200 hover:underline">
                            <MapPin className="h-3 w-3" /> {ev.geo.place || 'Phone location'}
                          </a>
                        )}
                      </div>
                      <span className="text-xs whitespace-nowrap text-faint">{formatDate(ev.at, true)}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-5 py-6 text-center text-sm text-muted">No journey updates yet.</p>
            )}
          </GlassPanel>

          {/* Phone GPS at start, on journey updates and at the end (fraud checks) */}
          {(trip.actualStartTime || geoPoints.length > 0) && (
            <GlassPanel title="Phone locations" subtitle={geoPoints.length ? `${geoPoints.length} recorded` : undefined} icon={MapPin} iconColor="text-emerald-300" bodyClassName="p-0">
              {geoPoints.length ? (
                <ul className="divide-y divide-line">
                  {geoPoints.map((p, i) => (
                    <li key={i} className="flex items-center gap-3 px-5 py-3">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${p.label === 'Trip start' ? 'bg-accent' : p.label === 'Trip end' ? 'bg-emerald-400' : 'bg-slate-400'}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{p.geo.place || 'Finding place name…'}</p>
                        <p className="truncate text-xs text-muted">
                          {p.label}
                          {p.note ? ` · ${p.note}` : ''}
                          {p.geo.accuracy ? ` · ±${p.geo.accuracy} m` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-faint">{formatDate(p.geo.capturedAt, true)}</span>
                      <a href={mapUrl(p.geo)} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-white/[0.06] hover:text-accent" title="Open on map" aria-label={`Open ${p.label} on the map`}>
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-6 text-center text-sm text-amber-300">No phone location was shared on this trip.</p>
              )}
            </GlassPanel>
          )}

          <GlassPanel
            title="Recorded expenses"
            subtitle={canSeeExpenses ? 'Fuel, tolls and other costs on this trip · rejected ones are not counted' : undefined}
            icon={Receipt}
            iconColor="text-amber-300"
            bodyClassName="p-0"
            action={
              canSeeExpenses && expenses.items.length > 0 ? (
                <span className="flex items-center gap-3">
                  {flaggedCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-red-300">
                      <ShieldAlert className="h-3.5 w-3.5" /> {flaggedCount} flagged
                    </span>
                  )}
                  <span className="font-mono text-sm font-semibold text-emerald-300">{formatCurrency(expenseTotal)}</span>
                </span>
              ) : null
            }
          >
            {!canSeeExpenses ? (
              <p className="px-5 py-6 text-center text-sm text-muted">Expenses are visible to finance roles.</p>
            ) : expenses.loading ? (
              <p className="px-5 py-6 text-center text-sm text-muted">Loading expenses…</p>
            ) : expenses.error ? (
              <p className="px-5 py-6 text-center text-sm text-red-300">{expenses.error}</p>
            ) : expenses.items.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-[11px] tracking-wide text-faint uppercase">
                      <th className="px-5 py-2.5 font-medium">Expense</th>
                      <th className="px-3 py-2.5 font-medium">Date</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                      <th className="px-3 py-2.5 font-medium">Receipts</th>
                      <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.items.map((e) => {
                      const em = EXPENSE_STATUS_META[e.status] || { label: e.status, badge: 'gray' };
                      return (
                        <tr key={e._id} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                          <td className="px-5 py-3">
                            <ExpenseLink expense={e} /> <span className="text-ink">· {e.category}</span>
                            {e.fuelLitres ? <span className="text-xs text-muted"> · {e.fuelLitres} L</span> : null}
                            {e.flagCount > 0 && (
                              <span className="ml-1.5 inline-flex items-center gap-0.5 rounded-full bg-red-500/15 px-1.5 text-[10px] font-semibold text-red-300" title="Red flags from the automatic checks">
                                <ShieldAlert className="h-3 w-3" /> {e.flagCount}
                              </span>
                            )}
                            <p className="max-w-[260px] truncate text-xs text-faint">
                              {e.description || 'No description'}
                              {e.submittedBy?.name ? ` · by ${e.submittedBy.name}` : ''}
                            </p>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap text-muted">{formatDate(e.expenseDate)}</td>
                          <td className="px-3 py-3">
                            <Badge color={em.badge} dot>
                              {em.label}
                            </Badge>
                          </td>
                          <td className="px-3 py-3 text-muted">
                            {e.attachments?.length ? (
                              <span className="flex items-center gap-1 text-sky-200">
                                <Paperclip className="h-3.5 w-3.5" /> {e.attachments.length}
                              </span>
                            ) : (
                              'None'
                            )}
                          </td>
                          <td className={`px-5 py-3 text-right font-mono whitespace-nowrap ${e.status === 'Rejected' ? 'text-faint line-through' : 'text-emerald-300'}`}>
                            {money(e.amount, e.currency)}
                            {e.originalCurrency && <span className="block text-[11px] text-muted no-underline">{money(e.originalAmount, e.originalCurrency)}</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-6 text-center text-sm text-muted">No expenses recorded for this trip.</p>
            )}
          </GlassPanel>
        </div>

        {/* ------------------------------------------------ side column */}
        <div className="space-y-4 lg:col-span-4">
          <GlassPanel title="Customer" icon={User}>
            <p className="text-sm font-medium text-ink">{trip.customerName || '—'}</p>
            {trip.customerPhone && (
              <a href={`tel:${trip.customerPhone}`} className="mt-1 flex items-center gap-1.5 text-sm text-sky-200 hover:underline">
                <Phone className="h-3.5 w-3.5" /> {trip.customerPhone}
              </a>
            )}
          </GlassPanel>

          <GlassPanel title="Vehicle" icon={Truck}>
            {trip.vehicle ? (
              <dl className="divide-y divide-line">
                <Row label="Registration">
                  {hasPermission('vehicles.view') ? (
                    <Link to="/vehicles" className="font-medium text-accent hover:underline">
                      {trip.vehicle.registrationNumber}
                    </Link>
                  ) : (
                    trip.vehicle.registrationNumber
                  )}
                </Row>
                <Row label="Model">{trip.vehicle.name}</Row>
                <Row label="Type">
                  {trip.vehicle.type}
                  {trip.vehicle.requiredLicenceClass ? ` · ${trip.vehicle.requiredLicenceClass}` : ''}
                </Row>
                <Row label="Odometer now">{trip.vehicle.currentOdometer != null ? `${trip.vehicle.currentOdometer} km` : '—'}</Row>
                {trip.vehicle.fuelEfficiencyKmpl ? <Row label="Normal mileage">{trip.vehicle.fuelEfficiencyKmpl} km/L</Row> : null}
              </dl>
            ) : (
              <p className="text-sm text-muted italic">No vehicle assigned yet.</p>
            )}
          </GlassPanel>

          <GlassPanel title="Driver" icon={IdCard} iconColor="text-emerald-300">
            {trip.driver ? (
              <dl className="divide-y divide-line">
                <Row label="Name">{trip.driver.fullName || trip.driver.user?.name}</Row>
                <Row label="Licence">{trip.driver.licenseNumber}</Row>
                <Row label="Classes">{(trip.driver.licenseClass || []).join(', ') || '—'}</Row>
                <Row label="Phone">
                  {trip.driver.phone ? (
                    <a href={`tel:${trip.driver.phone}`} className="text-sky-200 hover:underline">
                      {trip.driver.phone}
                    </a>
                  ) : (
                    '—'
                  )}
                </Row>
              </dl>
            ) : (
              <p className="text-sm text-muted italic">No driver assigned yet.</p>
            )}
          </GlassPanel>

          {(trip.startOdometerPhoto || trip.endOdometerPhoto || trip.startingOdometer != null) && (
            <GlassPanel title="Odometer proof" icon={Gauge} iconColor="text-teal-300">
              <div className="grid grid-cols-2 gap-3">
                <OdometerPhoto tripId={trip._id} which="start" available={!!trip.startOdometerPhoto} label={`Start${trip.startingOdometer != null ? ` · ${trip.startingOdometer} km` : ''}`} />
                <OdometerPhoto tripId={trip._id} which="end" available={!!trip.endOdometerPhoto} label={`End${trip.endingOdometer != null ? ` · ${trip.endingOdometer} km` : ''}`} />
              </div>
            </GlassPanel>
          )}

          <GlassPanel title="History" subtitle="Every change, who made it and when" icon={History}>
            {history.length ? (
              <ol className="relative space-y-4 border-l border-line-strong pl-5">
                {history.map((h, i) => {
                  const [label, dot] = historyMeta(h.action);
                  return (
                    <li key={h._id || i} className="relative">
                      <span className={`absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full ring-4 ring-surface ${dot}`} />
                      <p className="text-sm font-medium text-ink">{label}</p>
                      {h.details && <p className="text-xs text-muted">{h.details}</p>}
                      {h.reason && <p className="text-xs text-amber-300 italic">Reason: {h.reason}</p>}
                      <p className="mt-0.5 text-[11px] text-faint">
                        {formatDate(h.timestamp, true)} · {h.performedBy?.name || 'System'}
                      </p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-muted">No history yet.</p>
            )}
          </GlassPanel>

          <p className="flex items-center gap-1.5 px-1 text-[11px] text-faint">
            <FileText className="h-3 w-3" /> Created {formatDate(trip.createdAt, true)}
            {trip.createdBy?.name ? ` by ${trip.createdBy.name}` : ''}
          </p>
        </div>
      </div>

      {/* Dialogs reused from Trip Management */}
      <TripAssignModal trip={modal === 'assign' ? trip : null} isOpen={modal === 'assign'} onClose={() => setModal(null)} onSuccess={load} />
      <TripFormModal isOpen={modal === 'edit'} initialData={modal === 'edit' ? trip : null} onClose={() => setModal(null)} onSuccess={load} />
      <TripExpenseModal trip={modal === 'expense' ? trip : null} isOpen={modal === 'expense'} onClose={() => setModal(null)} onSuccess={load} />
      <TripStatusActionModal
        trip={modal === 'reject' || modal === 'cancel' ? trip : null}
        action={modal === 'reject' || modal === 'cancel' ? modal : null}
        isOpen={modal === 'reject' || modal === 'cancel'}
        onClose={() => setModal(null)}
        onSuccess={load}
      />
    </div>
  );
}
