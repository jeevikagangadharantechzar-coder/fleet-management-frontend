import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Button from '../../components/ui/Button';
import FormField, { Input, Select } from '../../components/ui/FormField';
import Checkbox from '../../components/ui/Checkbox';
import tripService from '../../services/tripService';
import settingsService from '../../services/settingsService';
import useAuth from '../../hooks/useAuth';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/api';
import { ArrowLeft, ClipboardList, Loader2, MapPinned, Save, User, UserRoundCheck } from 'lucide-react';

// Value for <input type="datetime-local"> in the user's own time zone.
const toLocalInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

function Section({ icon: Icon, title, children }) {
  return (
    <section className="space-y-4 border-b border-line p-5 last:border-b-0 sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Icon className="h-4 w-4 text-accent" />
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function CreateTripPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const now = new Date();
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
  const inFourHours = new Date(now.getTime() + 4 * 60 * 60 * 1000);

  const [formData, setFormData] = useState({
    tripTitle: '',
    customerName: '',
    customerPhone: '',
    pickupLocation: '',
    destination: '',
    scheduledStartTime: toLocalInput(inOneHour),
    expectedEndTime: toLocalInput(inFourHours),
    purpose: '',
    cargoDescription: '',
    passengerCount: '1',
    requiresApproval: false,
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  /* ---- Assign now (optional): needs trips.assign, like the assign dialog ---- */
  const { hasPermission } = useAuth();
  const canAssign = hasPermission('trips.assign');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [avail, setAvail] = useState({ vehicles: [], drivers: [], loading: false, error: null });
  // Company setting "New trips need manager approval" — then every trip needs approval.
  const [companyApproval, setCompanyApproval] = useState(false);

  useEffect(() => {
    settingsService
      .get()
      .then((s) => {
        if (s?.trips?.requireApproval) {
          setCompanyApproval(true);
          setFormData((prev) => ({ ...prev, requiresApproval: true }));
        }
      })
      .catch(() => {});
  }, []);

  // Free vehicles/drivers for the chosen time window (reloads shortly after the times change).
  const { scheduledStartTime, expectedEndTime } = formData;
  useEffect(() => {
    if (!canAssign) return undefined;
    const start = new Date(scheduledStartTime);
    const end = new Date(expectedEndTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
      setAvail({ vehicles: [], drivers: [], loading: false, error: 'Set a scheduled start before the expected arrival to see who is free.' });
      return undefined;
    }
    let alive = true;
    setAvail((a) => ({ ...a, loading: true, error: null }));
    const t = setTimeout(() => {
      Promise.all([tripService.getAvailableVehicles(start.toISOString(), end.toISOString()), tripService.getAvailableDrivers(start.toISOString(), end.toISOString())])
        .then(([vehicles, drivers]) => {
          if (!alive) return;
          setAvail({ vehicles: vehicles || [], drivers: drivers || [], loading: false, error: null });
          // Drop a selection that is no longer free in the new window
          setVehicleId((id) => (id && !(vehicles || []).some((v) => v._id === id) ? '' : id));
          setDriverId((id) => (id && !(drivers || []).some((d) => d._id === id) ? '' : id));
        })
        .catch((err) => alive && setAvail({ vehicles: [], drivers: [], loading: false, error: `Could not load availability: ${getErrorMessage(err)}` }));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [canAssign, scheduledStartTime, expectedEndTime]);

  // Only valid choices are offered. The server lists vehicles that are free, active, with valid documents
  // and not due for service, and drivers who are free with a valid licence and an active app account.
  // The chosen vehicle then limits the drivers to those holding its licence class.
  const holds = (d, cls) => !cls || (d?.licenseClass || []).includes(cls);
  const needs = avail.vehicles.find((v) => v._id === vehicleId)?.requiredLicenceClass || '';
  const vehicleOptions = avail.vehicles;
  const driverOptions = avail.drivers.filter((d) => holds(d, needs));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (Boolean(vehicleId) !== Boolean(driverId)) {
      toast.error('Choose both a vehicle and a driver, or leave both empty to assign later.');
      return;
    }
    setLoading(true);

    try {
      const payload = {
        tripTitle: formData.tripTitle || `${formData.pickupLocation} to ${formData.destination}`,
        customerName: formData.customerName,
        customerPhone: formData.customerPhone,
        pickupLocation: formData.pickupLocation,
        destination: formData.destination,
        tripDate: formData.scheduledStartTime.slice(0, 10),
        scheduledStartTime: new Date(formData.scheduledStartTime).toISOString(),
        expectedEndTime: new Date(formData.expectedEndTime).toISOString(),
        purpose: formData.purpose,
        cargoDescription: formData.cargoDescription || undefined,
        passengerCount: formData.passengerCount ? Number(formData.passengerCount) : 1,
        requiresApproval: Boolean(formData.requiresApproval),
        vehicle: vehicleId || undefined,
        driver: driverId || undefined,
      };

      const trip = await tripService.createTrip(payload);
      toast.success(
        trip.status === 'Assigned'
          ? `Trip ${trip.tripNumber} created and assigned – the driver has been notified.`
          : `Trip ${trip.tripNumber || ''} created (${trip.status}).`,
      );
      navigate('/trips');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Trips"
          title="New Trip Request"
          subtitle={
            canAssign
              ? 'Customer, route and timing for a new trip. Assign a vehicle and driver now, or later from Trip Management.'
              : 'Customer, route and timing for a new trip. A vehicle and driver are assigned afterwards.'
          }
          actions={
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/trips')}>
              Back to trips
            </Button>
          }
        />
      </ShardPanel>

      <ShardPanel index={1} delay={0.12} cols={4} rows={3}>
        <form onSubmit={handleSubmit} className="glass-panel edge-light">
          <Section icon={User} title="Customer">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <FormField label="Trip title" required>
                <Input required placeholder="e.g. Warehouse delivery batch 4" value={formData.tripTitle} onChange={(e) => handleChange('tripTitle', e.target.value)} />
              </FormField>
              <FormField label="Customer / client name" required>
                <Input required placeholder="e.g. Reliance Logistics Ltd" value={formData.customerName} onChange={(e) => handleChange('customerName', e.target.value)} />
              </FormField>
              <FormField label="Customer phone" required>
                <Input required type="tel" placeholder="e.g. +91 98765 43210" value={formData.customerPhone} onChange={(e) => handleChange('customerPhone', e.target.value)} />
              </FormField>
            </div>
          </Section>

          <Section icon={MapPinned} title="Route & timing">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormField label="Pickup location" required>
                <Input required placeholder="e.g. Central Depot A, Bangalore" value={formData.pickupLocation} onChange={(e) => handleChange('pickupLocation', e.target.value)} />
              </FormField>
              <FormField label="Destination" required>
                <Input required placeholder="e.g. Fulfilment Centre B, Mysore" value={formData.destination} onChange={(e) => handleChange('destination', e.target.value)} />
              </FormField>
              <FormField label="Scheduled start" required>
                <Input type="datetime-local" required value={formData.scheduledStartTime} onChange={(e) => handleChange('scheduledStartTime', e.target.value)} />
              </FormField>
              <FormField label="Expected arrival" required>
                <Input type="datetime-local" required min={formData.scheduledStartTime} value={formData.expectedEndTime} onChange={(e) => handleChange('expectedEndTime', e.target.value)} />
              </FormField>
            </div>
          </Section>

          <Section icon={ClipboardList} title="Trip details">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormField label="Purpose" required>
                <Input required placeholder="e.g. Scheduled freight delivery" value={formData.purpose} onChange={(e) => handleChange('purpose', e.target.value)} />
              </FormField>
              <FormField label="Passengers">
                <Input type="number" min="0" value={formData.passengerCount} onChange={(e) => handleChange('passengerCount', e.target.value)} />
              </FormField>
            </div>
            <FormField label="Cargo description">
              <Input placeholder="e.g. 50 pallets of packaged goods (about 4,500 kg)" value={formData.cargoDescription} onChange={(e) => handleChange('cargoDescription', e.target.value)} />
            </FormField>
            <div className="rounded-xl border border-line bg-white/[0.02] p-4">
              <Checkbox
                checked={formData.requiresApproval}
                onChange={(next) => handleChange('requiresApproval', next)}
                disabled={companyApproval}
                label="Needs manager approval"
                description={
                  companyApproval
                    ? 'Required for every new trip (Settings → Trips).'
                    : 'A manager must approve this trip before it is dispatched.'
                }
              />
            </div>
          </Section>

          {canAssign && (
            <Section icon={UserRoundCheck} title="Assign now (optional)">
              <p className="-mt-2 text-xs text-muted">
                Only vehicles and drivers free for the times above are listed. Leave both empty to assign later.
                {formData.requiresApproval && ' The driver is notified once a manager approves the trip.'}
              </p>
              {/* The two dropdowns always stay on the form; a problem is shown above them */}
              {avail.error && <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">{avail.error}</p>}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <FormField
                    label="Vehicle"
                    hint={
                      avail.loading
                        ? 'Checking availability…'
                        : `${vehicleOptions.length} vehicle${vehicleOptions.length === 1 ? '' : 's'} free, documents valid and not due for service`
                    }
                  >
                    <Select
                      value={vehicleId}
                      disabled={avail.loading || !!avail.error}
                      onChange={(e) => {
                        const id = e.target.value;
                        setVehicleId(id);
                        // a chosen driver without the licence the new vehicle needs is cleared
                        const cls = avail.vehicles.find((v) => v._id === id)?.requiredLicenceClass;
                        if (driverId && !holds(avail.drivers.find((d) => d._id === driverId), cls)) setDriverId('');
                      }}
                    >
                      <option value="">Assign later</option>
                      {vehicleOptions.map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.registrationNumber} — {v.name} ({v.type}
                          {v.requiredLicenceClass ? `, needs ${v.requiredLicenceClass}` : ''})
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField
                    label="Driver"
                    hint={
                      avail.loading
                        ? 'Checking availability…'
                        : needs
                          ? `${driverOptions.length} free driver${driverOptions.length === 1 ? '' : 's'} with a ${needs} licence`
                          : `${driverOptions.length} driver${driverOptions.length === 1 ? '' : 's'} free with a valid licence and app account`
                    }
                  >
                    <Select value={driverId} disabled={avail.loading || !!avail.error} onChange={(e) => setDriverId(e.target.value)}>
                      <option value="">Assign later</option>
                      {driverOptions.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.fullName || d.user?.name || 'Driver'} — {(d.licenseClass || []).join('/') || 'no class'} · {d.licenseNumber}
                        </option>
                      ))}
                    </Select>
                  </FormField>
              </div>
              {!avail.loading && !avail.error && vehicleId && !driverOptions.length && (
                <p className="text-xs text-amber-200">No free driver holds a {needs} licence for this time — pick another vehicle or assign later.</p>
              )}
              {avail.loading && (
                <p className="flex items-center gap-2 text-xs text-faint">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Refreshing who is free for this time…
                </p>
              )}
            </Section>
          )}

          <div className="flex flex-col-reverse gap-3 p-5 sm:flex-row sm:justify-end sm:p-6">
            <Button type="button" variant="ghost" onClick={() => navigate('/trips')} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" icon={Save} loading={loading}>
              {vehicleId && driverId ? 'Create & assign trip' : 'Create trip request'}
            </Button>
          </div>
        </form>
      </ShardPanel>
    </div>
  );
}
