import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import Button from '../../components/ui/Button';
import FormField, { Input } from '../../components/ui/FormField';
import Checkbox from '../../components/ui/Checkbox';
import tripService from '../../services/tripService';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/api';
import { ArrowLeft, ClipboardList, MapPinned, Save, User } from 'lucide-react';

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

  const handleSubmit = async (e) => {
    e.preventDefault();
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
      };

      const trip = await tripService.createTrip(payload);
      toast.success(`Trip ${trip.tripNumber || ''} created successfully!`);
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
          subtitle="Customer, route and timing for a new trip. A vehicle and driver are assigned afterwards."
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
                label="Needs manager approval"
                description="A manager must approve this trip before a vehicle and driver are assigned."
              />
            </div>
          </Section>

          <div className="flex flex-col-reverse gap-3 p-5 sm:flex-row sm:justify-end sm:p-6">
            <Button type="button" variant="ghost" onClick={() => navigate('/trips')} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" icon={Save} loading={loading}>
              Create trip request
            </Button>
          </div>
        </form>
      </ShardPanel>
    </div>
  );
}
