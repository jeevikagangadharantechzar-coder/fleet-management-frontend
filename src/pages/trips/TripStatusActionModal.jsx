import { useEffect, useState } from 'react';
import { Camera, MapPin } from 'lucide-react';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import FormField, { Input } from '../../components/ui/FormField';
import tripService from '../../services/tripService';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/api';
import useSettings from '../../hooks/useSettings';
import { getPosition, NO_LOCATION_MSG } from '../../utils/geo';

export default function TripStatusActionModal({ trip, action, isOpen, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [odometer, setOdometer] = useState('');
  const [reason, setReason] = useState('');
  const [photo, setPhoto] = useState(null);
  const [step, setStep] = useState('');
  const settings = useSettings();
  const fraud = settings?.fraudChecks || {};

  useEffect(() => {
    if (isOpen) {
      setOdometer('');
      setReason('');
      setPhoto(null);
      setStep('');
    }
  }, [isOpen, action]);

  if (!isOpen || !trip) return null;

  const getDetails = () => {
    switch (action) {
      case 'start':
        return {
          title: 'Start Trip Mission',
          subtitle: `Starting Trip ${trip.tripNumber}`,
          confirmText: 'Confirm & Start Mission',
          variant: 'primary',
          needOdometer: true,
          odometerLabel: 'Starting Odometer (km)',
          needReason: false,
        };
      case 'complete':
        return {
          title: 'Complete Trip Mission',
          subtitle: `Closing Trip ${trip.tripNumber}`,
          confirmText: 'Record & Complete',
          variant: 'primary',
          needOdometer: true,
          odometerLabel: 'Ending Odometer (km)',
          needReason: false,
        };
      case 'pause':
        return {
          title: 'Pause Trip Mission',
          subtitle: `Temporarily pause Trip ${trip.tripNumber}`,
          confirmText: 'Pause Trip',
          variant: 'warning',
          needOdometer: false,
          needReason: false,
        };
      case 'resume':
        return {
          title: 'Resume Trip Mission',
          subtitle: `Resume active progress on Trip ${trip.tripNumber}`,
          confirmText: 'Resume Trip',
          variant: 'primary',
          needOdometer: false,
          needReason: false,
        };
      case 'reject':
        return {
          title: 'Reject Trip Request',
          subtitle: `Reject Trip ${trip.tripNumber}`,
          confirmText: 'Reject Trip',
          variant: 'danger',
          needOdometer: false,
          needReason: true,
          reasonLabel: 'Rejection Reason',
        };
      case 'cancel':
        return {
          title: 'Cancel Trip Mission',
          subtitle: `Cancel scheduled Trip ${trip.tripNumber}`,
          confirmText: 'Cancel Trip',
          variant: 'danger',
          needOdometer: false,
          needReason: true,
          reasonLabel: 'Cancellation Reason',
        };
      case 'driver_reject':
        return {
          title: 'Decline Trip Assignment',
          subtitle: `Decline assignment for Trip ${trip.tripNumber}`,
          confirmText: 'Decline Assignment',
          variant: 'danger',
          needOdometer: false,
          needReason: true,
          reasonLabel: 'Reason for Declining',
        };
      default:
        return {
          title: 'Update Trip',
          subtitle: '',
          confirmText: 'Confirm',
          variant: 'primary',
          needOdometer: false,
          needReason: false,
        };
    }
  };

  const details = getDetails();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const needsProof = action === 'start' || action === 'complete';
    if (needsProof && fraud.requireOdometerPhoto && !photo) {
      toast.error('Take a photo of the odometer first.');
      return;
    }
    setLoading(true);

    try {
      // Phone GPS is recorded with every start / complete (it is part of the trip's route)
      let geo = null;
      if (needsProof) {
        setStep('Getting your location…');
        geo = await getPosition();
        setStep('');
        if (!geo && fraud.requireLocation) {
          toast.error(NO_LOCATION_MSG);
          return;
        }
        if (!geo) toast(NO_LOCATION_MSG, { icon: '📍' });
      }
      if (action === 'start') {
        await tripService.startTrip(trip._id, Number(odometer), photo, geo);
        toast.success('Trip started successfully');
      } else if (action === 'complete') {
        await tripService.completeTrip(trip._id, Number(odometer), photo, geo);
        toast.success('Trip completed successfully');
      } else if (action === 'pause') {
        await tripService.pauseTrip(trip._id);
        toast.success('Trip paused');
      } else if (action === 'resume') {
        await tripService.resumeTrip(trip._id);
        toast.success('Trip resumed');
      } else if (action === 'reject') {
        await tripService.rejectTrip(trip._id, reason);
        toast.success('Trip rejected');
      } else if (action === 'cancel') {
        await tripService.cancelTrip(trip._id, reason);
        toast.success('Trip cancelled');
      } else if (action === 'driver_reject') {
        await tripService.driverRejectTrip(trip._id, reason);
        toast.success('Trip assignment declined');
      }
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
      setStep('');
    }
  };

  return (
    <MotionModal
      isOpen={isOpen}
      onClose={onClose}
      title={details.title}
      subtitle={details.subtitle}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {details.needOdometer && (
          <FormField label={details.odometerLabel} required>
            <Input
              type="number"
              required
              placeholder={action === 'start' ? (trip.vehicle?.currentOdometer ? `Current: ${trip.vehicle.currentOdometer}` : '0') : 'Enter ending odometer reading'}
              value={odometer}
              onChange={(e) => setOdometer(e.target.value)}
              min={action === 'complete' && trip.startingOdometer ? trip.startingOdometer : 0}
            />
            {action === 'complete' && trip.startingOdometer && (
              <p className="text-xs text-slate-400 mt-1">
                Starting odometer was recorded as <strong className="text-slate-200">{trip.startingOdometer} km</strong>.
              </p>
            )}
          </FormField>
        )}

        {details.needOdometer && (
          <OdometerPhoto photo={photo} onChange={setPhoto} required={fraud.requireOdometerPhoto} />
        )}

        {details.needOdometer && (
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <MapPin className="h-3.5 w-3.5" /> {step || 'Your phone location is recorded when you confirm.'}
          </p>
        )}

        {details.needReason && (
          <FormField label={details.reasonLabel} required>
            <Input
              required
              placeholder="State clear operational reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </FormField>
        )}

        {!details.needOdometer && !details.needReason && (
          <p className="text-slate-300 text-sm">
            Are you sure you want to {action} trip <strong className="text-white">{trip.tripNumber}</strong>?
          </p>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-700/50">
          <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant={details.variant} loading={loading}>
            {details.confirmText}
          </Button>
        </div>
      </form>
    </MotionModal>
  );
}


/*
 * Odometer photo. On phones `capture` opens the camera directly (not the gallery),
 * so an old photo is harder to reuse.
 */
function OdometerPhoto({ photo, onChange, required }) {
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  return (
    <FormField label="Odometer photo" htmlFor="odo-photo" required={required} hint="The reading must be readable in the photo">
      <div className="flex items-center gap-3">
        {preview ? (
          <img src={preview} alt="Odometer" className="h-20 w-28 rounded-lg border border-slate-700 object-cover" />
        ) : (
          <div className="flex h-20 w-28 items-center justify-center rounded-lg border border-dashed border-slate-600 text-slate-500">
            <Camera className="h-6 w-6" />
          </div>
        )}
        <label htmlFor="odo-photo" className="cursor-pointer rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-200 hover:border-slate-400">
          {photo ? 'Retake photo' : 'Take photo'}
        </label>
        <input
          id="odo-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] || null)}
        />
      </div>
    </FormField>
  );
}
