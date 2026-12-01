import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import { FormField, Input, Select } from '../../components/ui/FormField';
import tripService from '../../services/tripService';
import { getErrorMessage } from '../../services/api';
import { getPosition, NO_LOCATION_MSG } from '../../utils/geo';

// Driver journey update: location, note, delay or issue. The phone's GPS is attached when allowed.
const TYPES = [
  { value: 'location', label: 'Location update' },
  { value: 'note', label: 'Trip note' },
  { value: 'delay', label: 'Delay (notifies managers)' },
  { value: 'issue', label: 'Issue / problem (notifies managers)' },
  { value: 'fuel', label: 'Fuel stop' },
];

export default function JourneyUpdateModal({ trip, open, onClose, onSaved }) {
  const [eventType, setEventType] = useState('location');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [fuelLitres, setFuelLitres] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setEventType('location');
      setLocation('');
      setMessage('');
      setFuelLitres('');
    }
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    if (!location.trim() && !message.trim() && eventType !== 'location') {
      toast.error('Add a location or a note');
      return;
    }
    setSaving(true);
    try {
      const geo = await getPosition();
      if (!geo && !location.trim() && !message.trim()) {
        toast.error(NO_LOCATION_MSG);
        return;
      }
      await tripService.addTripEvent(trip._id, { eventType, location: location.trim(), message: message.trim(), fuelLitres: eventType === 'fuel' && fuelLitres ? Number(fuelLitres) : undefined, geo: geo || undefined });
      toast.success(geo ? 'Journey update sent with your location' : 'Journey update sent (no location)');
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!trip) return null;
  return (
    <MotionModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      title="Journey update"
      subtitle={`${trip.tripNumber} · ${trip.pickupLocation} → ${trip.destination}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="journey-form" loading={saving}>
            Send update
          </Button>
        </>
      }
    >
      <form id="journey-form" onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Update type" htmlFor="j-type">
          <Select id="j-type" value={eventType} onChange={(e) => setEventType(e.target.value)} options={TYPES} />
        </FormField>
        <FormField label="Current location" htmlFor="j-location" hint="Optional – your phone's GPS location is attached automatically">
          <Input id="j-location" maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} />
        </FormField>
        {eventType === 'fuel' && (
          <FormField label="Fuel (litres)" htmlFor="j-fuel">
            <Input id="j-fuel" type="number" inputMode="decimal" min="0" step="0.01" value={fuelLitres} onChange={(e) => setFuelLitres(e.target.value)} />
          </FormField>
        )}
        <FormField label="Note" htmlFor="j-note">
          <Input id="j-note" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={eventType === 'delay' ? 'Why, and the new ETA' : ''} />
        </FormField>
      </form>
    </MotionModal>
  );
}
