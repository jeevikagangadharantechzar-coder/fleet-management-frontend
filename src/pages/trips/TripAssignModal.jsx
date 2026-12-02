import { useState, useEffect } from 'react';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import FormField, { Select, Input } from '../../components/ui/FormField';
import tripService from '../../services/tripService';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/api';

export default function TripAssignModal({ trip, isOpen, onClose, onSuccess }) {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen || !trip) return;
    setVehicleId(trip.vehicle?._id || trip.vehicle || '');
    setDriverId(trip.driver?._id || trip.driver || '');
    setNotes('');

    // Ensure robust start and end time fallbacks so availability check doesn't 400
    const now = new Date();
    const fallbackStart = now.toISOString();
    const fallbackEnd = new Date(now.getTime() + 4 * 3600 * 1000).toISOString();

    const start = trip.scheduledStartTime || trip.startTime || trip.tripDate || fallbackStart;
    const end = trip.expectedEndTime || trip.endTime || fallbackEnd;

    setFetching(true);
    Promise.all([
      tripService.getAvailableVehicles(start, end, trip._id),
      tripService.getAvailableDrivers(start, end, trip._id)
    ])
      .then(([vList, dList]) => {
        setVehicles(vList || []);
        setDrivers(dList || []);
      })
      .catch((err) => {
        toast.error('Could not load availability: ' + getErrorMessage(err));
      })
      .finally(() => setFetching(false));
  }, [isOpen, trip]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!vehicleId || !driverId) {
      toast.error('Please select both a vehicle and a driver.');
      return;
    }
    setLoading(true);
    try {
      // Backend expects { vehicle: vehicleId, driver: driverId }
      await tripService.assignTrip(trip._id, {
        vehicle: vehicleId,
        driver: driverId,
        vehicleId,
        driverId,
        notes,
      });
      toast.success('Vehicle and driver assigned successfully');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Licence class the selected vehicle requires (from its type in Settings)
  const needs = vehicles.find((v) => v._id === vehicleId)?.requiredLicenceClass || '';
  // Only drivers who hold that licence are offered (free, valid licence and active app account come from the server)
  const driverOptions = drivers.filter((d) => !needs || (d.licenseClass || []).includes(needs));

  return (
    <MotionModal
      isOpen={isOpen}
      onClose={onClose}
      title={trip?.vehicle || trip?.driver ? 'Reassign Trip Resource' : 'Assign Vehicle & Driver'}
      subtitle={`Trip ${trip?.tripNumber || ''} (${trip?.pickupLocation || trip?.origin} → ${trip?.destination})`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {fetching ? (
          <div className="py-8 text-center text-slate-400">Checking resource availability in MongoDB...</div>
        ) : (
          <>
            <FormField label="Assigned Vehicle" required>
              <Select
                value={vehicleId}
                onChange={(e) => {
                  const next = vehicles.find((v) => v._id === e.target.value);
                  setVehicleId(e.target.value);
                  // a chosen driver without the licence this vehicle needs is cleared
                  const chosen = drivers.find((d) => d._id === driverId);
                  if (chosen && next?.requiredLicenceClass && !(chosen.licenseClass || []).includes(next.requiredLicenceClass)) setDriverId('');
                }}
                required
              >
                <option value="">Select an available vehicle</option>
                {vehicles.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.registrationNumber || v.licensePlate} — {v.name || `${v.make} ${v.model}`} ({v.type}
                    {v.requiredLicenceClass ? `, needs ${v.requiredLicenceClass}` : ''})
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Assigned Driver"
              required
              hint={needs ? `Showing drivers with a ${needs} licence (${driverOptions.length} free)` : 'Only free drivers with a valid licence and app account are listed'}
            >
              <Select
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                required
              >
                <option value="">{needs && !driverOptions.length ? `No free driver holds a ${needs} licence` : 'Select an available driver'}</option>
                {driverOptions.map((d) => {
                  const holds = true; // only qualified drivers are listed
                  return (
                    <option key={d._id} value={d._id} disabled={!holds}>
                      {d.fullName || d.user?.name || 'Driver'} — {(d.licenseClass || []).join('/') || 'no class'} · {d.licenseNumber} (Exp: {new Date(d.licenseExpiryDate || d.licenseExpiry).toLocaleDateString()})
                      {holds ? '' : ` — no ${needs} licence`}
                    </option>
                  );
                })}
              </Select>
            </FormField>

            <FormField label="Dispatch / Reassignment Notes">
              <Input
                placeholder="Optional notes or operational reasoning"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FormField>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-700/50">
              <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={loading}>
                Save Assignment
              </Button>
            </div>
          </>
        )}
      </form>
    </MotionModal>
  );
}
