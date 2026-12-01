import { useCallback, useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import IconButton from '../../components/ui/IconButton';
import { FormField, Input, Select } from '../../components/ui/FormField';
import AttachmentManager, { useAttachmentDraft } from '../../components/ui/AttachmentManager';
import { vehicleService } from '../../services/fleetService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import useSettings from '../../hooks/useSettings';
import useFormDraft from '../../hooks/useFormDraft';
import DraftNotice from '../../components/ui/DraftNotice';

const EMPTY = { registrationNumber: '', name: '', type: '', capacity: 4, cargoCapacityKg: 0, currentOdometer: 0, nextServiceKm: '', fuelEfficiencyKmpl: '', documents: [] };
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Register (vehicle = null) or edit a vehicle, including its documents.
export default function VehicleFormModal({ open, vehicle, onClose, onSaved }) {
  const settings = useSettings();
  const isEdit = !!vehicle;
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: EMPTY });
  // Unsaved entries survive closing the modal (click outside / Esc / X) and page refreshes.
  const draft = useFormDraft(isEdit ? `vehicle:${vehicle._id}` : 'vehicle:new');
  const [restored, setRestored] = useState(false);
  const docs = useFieldArray({ control, name: 'documents' });
  // Uploaded files: removals and new files are applied when the form is saved (Cancel discards them)
  const files = useAttachmentDraft(vehicle?.attachments);
  const { reset: resetFiles } = files;

  const initialValues = useCallback(
    () =>
      isEdit
        ? {
            ...EMPTY,
            ...vehicle,
            nextServiceKm: vehicle.nextServiceKm ?? '',
            fuelEfficiencyKmpl: vehicle.fuelEfficiencyKmpl ?? '',
            documents: (vehicle.documents || []).map((d) => ({ documentType: d.documentType, documentNumber: d.documentNumber, expiryDate: day(d.expiryDate) })),
          }
        : { ...EMPTY, type: settings?.vehicleTypes?.[0]?.name || '' },
    [isEdit, vehicle, settings],
  );

  useEffect(() => {
    if (!open) return;
    resetFiles();
    const saved = draft.load();
    reset(saved ? { ...initialValues(), ...saved.values } : initialValues());
    setRestored(!!saved);
  }, [open, reset, resetFiles, initialValues, draft]);

  // Save a draft on every change the user makes (resets are ignored: they have no field name).
  useEffect(() => {
    if (!open) return undefined;
    const sub = watch((values, { name }) => {
      if (name) draft.save({ values });
    });
    return () => sub.unsubscribe();
  }, [open, watch, draft]);

  const discardDraft = () => {
    draft.clear();
    reset(initialValues());
    setRestored(false);
  };

  const cancel = () => {
    draft.clear(); // Cancel is an explicit "throw this away"
    onClose();
  };

  const onSubmit = async (v) => {
    const payload = {
      registrationNumber: v.registrationNumber,
      name: v.name,
      type: v.type,
      capacity: Number(v.capacity) || 1,
      cargoCapacityKg: Number(v.cargoCapacityKg) || 0,
      currentOdometer: Number(v.currentOdometer) || 0,
      fuelEfficiencyKmpl: v.fuelEfficiencyKmpl === '' || v.fuelEfficiencyKmpl == null ? null : Number(v.fuelEfficiencyKmpl),
      documents: v.documents,
      ...(v.nextServiceKm !== '' && { nextServiceKm: Number(v.nextServiceKm) }),
    };
    try {
      const res = isEdit ? await vehicleService.update(vehicle._id, payload) : await vehicleService.create(payload);
      draft.clear(); // saved on the server - the draft is no longer needed
      // Then apply file changes (a new vehicle gets its files right after it is created)
      if (files.dirty) {
        try {
          await files.commit(res.data._id, vehicleService);
        } catch (fileErr) {
          toast.error(`${isEdit ? 'Vehicle saved' : 'Vehicle registered'}, but the files were not all saved: ${getErrorMessage(fileErr)}`);
          onSaved();
          onClose();
          return;
        }
      }
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      const fe = getFieldErrors(err);
      Object.entries(fe).forEach(([f, message]) => setError(f, { message }));
      if (err.response?.status === 409) setError('registrationNumber', { message: 'This registration number already exists' });
      else if (!Object.keys(fe).length) toast.error(getErrorMessage(err));
    }
  };

  const types = settings?.vehicleTypes || [];
  return (
    <MotionModal
      open={open}
      onClose={onClose}
      size="lg"
      closeDisabled={isSubmitting}
      title={isEdit ? `Edit ${vehicle.registrationNumber}` : 'Register vehicle'}
      footer={
        <>
          <Button variant="secondary" onClick={cancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="vehicle-form" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Register vehicle'}
          </Button>
        </>
      }
    >
      <form id="vehicle-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {restored && <DraftNotice onDiscard={discardDraft} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Registration number" htmlFor="v-reg" required error={errors.registrationNumber?.message}>
            <Input id="v-reg" className="uppercase" error={errors.registrationNumber} {...register('registrationNumber', { required: 'Required', minLength: { value: 4, message: 'At least 4 characters' } })} />
          </FormField>
          <FormField label="Model / name" htmlFor="v-name" required error={errors.name?.message}>
            <Input id="v-name" error={errors.name} {...register('name', { required: 'Required', minLength: { value: 2, message: 'At least 2 characters' } })} />
          </FormField>
          <FormField label="Vehicle type" htmlFor="v-type" required error={errors.type?.message} hint="Types and their licence class are set in Settings">
            <Select id="v-type" error={errors.type} options={types.map((t) => ({ value: t.name, label: t.licenceClass ? `${t.name} (${t.licenceClass})` : t.name }))} {...register('type', { required: 'Required' })} />
          </FormField>
          <FormField label="Seating capacity" htmlFor="v-cap" error={errors.capacity?.message}>
            <Input id="v-cap" type="number" min="1" error={errors.capacity} {...register('capacity', { min: { value: 1, message: 'At least 1' } })} />
          </FormField>
          <FormField label="Cargo capacity (kg)" htmlFor="v-cargo">
            <Input id="v-cargo" type="number" min="0" {...register('cargoCapacityKg')} />
          </FormField>
          <FormField label="Current odometer (km)" htmlFor="v-odo" error={errors.currentOdometer?.message} hint={isEdit ? 'Cannot be lowered' : undefined}>
            <Input id="v-odo" type="number" min="0" error={errors.currentOdometer} {...register('currentOdometer')} />
          </FormField>
          <FormField label="Normal mileage (km per litre)" htmlFor="v-kmpl" error={errors.fuelEfficiencyKmpl?.message} hint="Flags fuel claims far above what a trip's distance needs">
            <Input
              id="v-kmpl"
              type="number"
              min="0"
              max="100"
              step="0.1"
              error={errors.fuelEfficiencyKmpl}
              {...register('fuelEfficiencyKmpl', { min: { value: 0, message: 'Cannot be negative' }, max: { value: 100, message: 'Over 100 km/L looks wrong' } })}
            />
          </FormField>
          <FormField
            label="Next service at (km)"
            htmlFor="v-next"
            hint={isEdit ? 'Updated automatically when a work order is completed' : `Leave empty to use the ${settings?.maintenance?.serviceIntervalKm ?? ''} km interval`}
          >
            <Input id="v-next" type="number" min="0" {...register('nextServiceKm')} />
          </FormField>
        </div>

        <div className="rounded-2xl border border-line bg-white/[0.02] p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Documents</p>
            <Button size="sm" variant="secondary" icon={Plus} onClick={() => docs.append({ documentType: settings?.vehicleDocumentTypes?.[0] || '', documentNumber: '', expiryDate: '' })}>
              Add document
            </Button>
          </div>
          {docs.fields.length === 0 && <p className="text-xs text-muted">No documents yet. Expired documents block a vehicle from trips.</p>}
          <div className="space-y-3">
            {docs.fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <FormField label={i === 0 ? 'Type' : undefined}>
                  <Select aria-label="Document type" options={(settings?.vehicleDocumentTypes || []).map((t) => ({ value: t, label: t }))} {...register(`documents.${i}.documentType`, { required: true })} />
                </FormField>
                <FormField label={i === 0 ? 'Number' : undefined}>
                  <Input aria-label="Document number" {...register(`documents.${i}.documentNumber`, { required: 'Required' })} />
                </FormField>
                <FormField label={i === 0 ? 'Expiry date' : undefined}>
                  <Input aria-label="Expiry date" type="date" {...register(`documents.${i}.expiryDate`, { required: 'Required' })} />
                </FormField>
                <IconButton icon={Trash2} title="Remove document" tone="danger" onClick={() => docs.remove(i)} />
              </div>
            ))}
          </div>
        </div>

        <AttachmentManager
          id="vehicle-files"
          title="Attachments"
          hint="RC, insurance, permit, fitness certificate, photos – images, PDF, Word or Excel"
          emptyText="No files attached yet."
          existing={files.visible}
          files={files.files}
          onFilesChange={files.setFiles}
          onRemoveExisting={files.removeExisting}
          fetchBlob={isEdit ? (att) => vehicleService.attachmentBlob(vehicle._id, att._id) : undefined}
        />
      </form>
    </MotionModal>
  );
}
