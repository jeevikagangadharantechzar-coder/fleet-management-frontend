import { useState, useEffect } from 'react';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import FormField, { Input, Select } from '../../components/ui/FormField';
import tripService from '../../services/tripService';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/api';

export default function TripFormModal({ isOpen, onClose, onSuccess, initialData = null }) {
  const isEdit = Boolean(initialData);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    tripTitle: '',
    customerName: '',
    customerPhone: '',
    pickupLocation: '',
    destination: '',
    scheduledStartTime: '',
    expectedEndTime: '',
    purpose: '',
    cargoDescription: '',
    passengerCount: '1',
    requiresApproval: false,
    priority: 'medium',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        tripTitle: initialData.tripTitle || '',
        customerName: initialData.customerName || '',
        customerPhone: initialData.customerPhone || '',
        pickupLocation: initialData.pickupLocation || initialData.origin || '',
        destination: initialData.destination || '',
        scheduledStartTime: initialData.scheduledStartTime
          ? new Date(initialData.scheduledStartTime).toISOString().slice(0, 16)
          : initialData.startTime ? new Date(initialData.startTime).toISOString().slice(0, 16) : '',
        expectedEndTime: initialData.expectedEndTime
          ? new Date(initialData.expectedEndTime).toISOString().slice(0, 16)
          : initialData.endTime ? new Date(initialData.endTime).toISOString().slice(0, 16) : '',
        purpose: initialData.purpose || '',
        cargoDescription: initialData.cargoDescription || '',
        passengerCount: initialData.passengerCount || '1',
        requiresApproval: Boolean(initialData.requiresApproval),
        priority: initialData.priority || 'medium',
      });
    } else {
      const now = new Date();
      const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
      const inFourHours = new Date(now.getTime() + 4 * 60 * 60 * 1000);

      setFormData({
        tripTitle: '',
        customerName: '',
        customerPhone: '',
        pickupLocation: '',
        destination: '',
        scheduledStartTime: inOneHour.toISOString().slice(0, 16),
        expectedEndTime: inFourHours.toISOString().slice(0, 16),
        purpose: '',
        cargoDescription: '',
        passengerCount: '1',
        requiresApproval: false,
        priority: 'medium',
      });
    }
  }, [initialData, isOpen]);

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
        tripDate: new Date(formData.scheduledStartTime).toISOString().slice(0, 10),
        scheduledStartTime: new Date(formData.scheduledStartTime).toISOString(),
        expectedEndTime: new Date(formData.expectedEndTime).toISOString(),
        purpose: formData.purpose,
        cargoDescription: formData.cargoDescription || undefined,
        passengerCount: formData.passengerCount ? Number(formData.passengerCount) : 1,
        requiresApproval: Boolean(formData.requiresApproval),
      };

      if (isEdit) {
        await tripService.updateTrip(initialData._id, payload);
        toast.success('Trip updated successfully');
      } else {
        await tripService.createTrip(payload);
        toast.success('Trip created successfully');
      }
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <MotionModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Trip Schedule' : 'Create New Trip Schedule'}
      subtitle="Fill in mission route and customer schedule parameters"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField label="Trip Title" required>
            <Input
              required
              placeholder="e.g. Express Delivery Batch"
              value={formData.tripTitle}
              onChange={(e) => handleChange('tripTitle', e.target.value)}
            />
          </FormField>

          <FormField label="Customer Name" required>
            <Input
              required
              placeholder="Client / Company Name"
              value={formData.customerName}
              onChange={(e) => handleChange('customerName', e.target.value)}
            />
          </FormField>

          <FormField label="Customer Phone" required>
            <Input
              required
              placeholder="+91..."
              value={formData.customerPhone}
              onChange={(e) => handleChange('customerPhone', e.target.value)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Pickup Location / Origin" required>
            <Input
              required
              placeholder="Starting Depot / Origin"
              value={formData.pickupLocation}
              onChange={(e) => handleChange('pickupLocation', e.target.value)}
            />
          </FormField>

          <FormField label="Destination" required>
            <Input
              required
              placeholder="Destination Location"
              value={formData.destination}
              onChange={(e) => handleChange('destination', e.target.value)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Planned Departure Time" required>
            <Input
              type="datetime-local"
              required
              value={formData.scheduledStartTime}
              onChange={(e) => handleChange('scheduledStartTime', e.target.value)}
            />
          </FormField>

          <FormField label="Estimated Arrival Time" required>
            <Input
              type="datetime-local"
              required
              value={formData.expectedEndTime}
              onChange={(e) => handleChange('expectedEndTime', e.target.value)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Purpose / Description" required>
            <Input
              required
              placeholder="Operational purpose"
              value={formData.purpose}
              onChange={(e) => handleChange('purpose', e.target.value)}
            />
          </FormField>

          <FormField label="Passenger Count">
            <Input
              type="number"
              min="0"
              value={formData.passengerCount}
              onChange={(e) => handleChange('passengerCount', e.target.value)}
            />
          </FormField>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <input
            type="checkbox"
            id="modalRequiresApproval"
            checked={formData.requiresApproval}
            onChange={(e) => handleChange('requiresApproval', e.target.checked)}
            className="w-4 h-4 rounded border-slate-700 text-brand focus:ring-brand/40 bg-slate-900"
          />
          <label htmlFor="modalRequiresApproval" className="text-sm text-slate-300 cursor-pointer">
            Requires Manager Approval before Dispatch Assignment
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-700/50">
          <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            {isEdit ? 'Save Changes' : 'Schedule Trip'}
          </Button>
        </div>
      </form>
    </MotionModal>
  );
}
