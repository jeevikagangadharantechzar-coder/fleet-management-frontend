import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import { FormField, Input, Select, Textarea } from '../../components/ui/FormField';
import { maintenanceService, vehicleService } from '../../services/fleetService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import useSettings from '../../hooks/useSettings';

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

// Raise a work request: scheduled service or a reported issue.
export default function WorkOrderFormModal({ open, vehicle, onClose, onSaved }) {
  const settings = useSettings();
  const [vehicles, setVehicles] = useState([]);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();

  useEffect(() => {
    if (!open) return;
    reset({ vehicle: vehicle?._id || '', requestType: 'Reported issue', maintenanceType: settings?.maintenanceTypes?.[0] || '', priority: 'Medium', title: '', symptoms: '', scheduledDate: '' });
    if (!vehicle) vehicleService.list({ limit: 100, active: 'true' }).then((r) => setVehicles(r.data || [])).catch(() => setVehicles([]));
  }, [open, vehicle, reset, settings]);

  const onSubmit = async (v) => {
    try {
      const res = await maintenanceService.create(v);
      toast.success(`${res.data.woNumber} created`);
      onSaved?.();
      onClose();
    } catch (err) {
      const fe = getFieldErrors(err);
      Object.entries(fe).forEach(([f, message]) => setError(f, { message }));
      if (!Object.keys(fe).length) toast.error(getErrorMessage(err));
    }
  };

  return (
    <MotionModal
      open={open}
      onClose={onClose}
      size="lg"
      closeDisabled={isSubmitting}
      title={vehicle ? `Maintenance request · ${vehicle.registrationNumber}` : 'New maintenance request'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="wo-form" loading={isSubmitting}>
            Create request
          </Button>
        </>
      }
    >
      <form id="wo-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {!vehicle && (
          <FormField label="Vehicle" htmlFor="wo-vehicle" required error={errors.vehicle?.message}>
            <Select
              id="wo-vehicle"
              error={errors.vehicle}
              placeholder="Select a vehicle…"
              options={vehicles.map((v) => ({ value: v._id, label: `${v.registrationNumber} · ${v.name}` }))}
              {...register('vehicle', { required: 'Select a vehicle' })}
            />
          </FormField>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Request type" htmlFor="wo-rt">
            <Select id="wo-rt" options={[{ value: 'Reported issue', label: 'Reported issue' }, { value: 'Scheduled', label: 'Scheduled service' }]} {...register('requestType')} />
          </FormField>
          <FormField label="Maintenance type" htmlFor="wo-type" required>
            <Select id="wo-type" options={(settings?.maintenanceTypes || []).map((t) => ({ value: t, label: t }))} {...register('maintenanceType', { required: true })} />
          </FormField>
          <FormField label="Priority" htmlFor="wo-pri">
            <Select id="wo-pri" options={PRIORITIES.map((p) => ({ value: p, label: p }))} {...register('priority')} />
          </FormField>
        </div>
        <FormField label="Title" htmlFor="wo-title" required error={errors.title?.message}>
          <Input id="wo-title" placeholder="e.g. Brake noise, 10,000 km service" error={errors.title} {...register('title', { required: 'Required', minLength: { value: 3, message: 'At least 3 characters' } })} />
        </FormField>
        <FormField label="Symptoms / details" htmlFor="wo-sym">
          <Textarea id="wo-sym" rows={3} {...register('symptoms')} />
        </FormField>
        <FormField label="Scheduled date" htmlFor="wo-date" hint="Optional">
          <Input id="wo-date" type="date" {...register('scheduledDate')} />
        </FormField>
      </form>
    </MotionModal>
  );
}
