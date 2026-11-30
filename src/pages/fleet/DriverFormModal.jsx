import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import { FormField, Input, Select } from '../../components/ui/FormField';
import AttachmentManager, { useAttachmentDraft } from '../../components/ui/AttachmentManager';
import { driverService } from '../../services/fleetService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import useSettings from '../../hooks/useSettings';
import useFormDraft from '../../hooks/useFormDraft';
import DraftNotice from '../../components/ui/DraftNotice';

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Register a driver (linked to an existing user account) or edit one.
export default function DriverFormModal({ open, driver, onClose, onSaved }) {
  const settings = useSettings();
  const isEdit = !!driver;
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm();
  // Unsaved entries survive closing the modal (click outside / Esc / X) and page refreshes.
  const draft = useFormDraft(isEdit ? `driver:${driver._id}` : 'driver:new');
  const [restored, setRestored] = useState(false);
  const classesRef = useRef(classes);
  const pendingUser = useRef(null); // drafted user account, applied once the user list has loaded
  useEffect(() => {
    classesRef.current = classes;
  }, [classes]);
  // A phone is mandatory for drivers: optional only when the linked user already has one.
  const selectedUser = users.find((u) => u._id === watch('user'));
  const phoneRequired = isEdit ? !driver?.phone : !selectedUser?.phone;
  const phoneHint = isEdit ? undefined : selectedUser?.phone ? `Leave empty to use ${selectedUser.phone}` : selectedUser ? 'This user has no phone on file – enter one' : "Defaults to the user's phone";
  // Uploaded files: removals and new files are applied when the form is saved (Cancel discards them)
  const files = useAttachmentDraft(driver?.attachments);
  const { reset: resetFiles } = files;

  const initialValues = useCallback(
    () => ({
      user: '',
      fullName: driver?.fullName || '',
      phone: driver?.phone || '',
      licenseNumber: driver?.licenseNumber || '',
      licenseExpiryDate: day(driver?.licenseExpiryDate),
      status: driver?.status === 'on_leave' ? 'on_leave' : 'available',
      address: driver?.address || '',
      emergencyContact: driver?.emergencyContact || '',
    }),
    [driver],
  );

  useEffect(() => {
    if (!open) return;
    resetFiles();
    const saved = draft.load();
    reset(saved ? { ...initialValues(), ...saved.values } : initialValues());
    setClasses(saved?.classes || driver?.licenseClass || []);
    setRestored(!!saved);
    pendingUser.current = saved?.values?.user || null;
    if (!isEdit) driverService.linkableUsers().then(setUsers).catch(() => setUsers([]));
  }, [open, driver, isEdit, reset, resetFiles, initialValues, draft]);

  // The user dropdown fills in after loading, so re-select the drafted user then.
  useEffect(() => {
    const u = pendingUser.current;
    if (u && users.some((x) => x._id === u)) {
      setValue('user', u);
      pendingUser.current = null;
    }
  }, [users, setValue]);

  // Save a draft on every change the user makes (resets are ignored: they have no field name).
  useEffect(() => {
    if (!open) return undefined;
    const sub = watch((values, { name }) => {
      if (name) draft.save({ values, classes: classesRef.current });
    });
    return () => sub.unsubscribe();
  }, [open, watch, draft]);

  const toggleClass = (c, on) => {
    const next = on ? [...classesRef.current, c] : classesRef.current.filter((x) => x !== c);
    classesRef.current = next;
    setClasses(next);
    draft.save({ values: getValues(), classes: next });
  };

  const discardDraft = () => {
    draft.clear();
    reset(initialValues());
    setClasses(driver?.licenseClass || []);
    setRestored(false);
  };

  const cancel = () => {
    draft.clear(); // Cancel is an explicit "throw this away"
    onClose();
  };

  const onSubmit = async (v) => {
    if (!classes.length) {
      toast.error('Select at least one licence class');
      return;
    }
    const payload = { ...v, licenseClass: classes };
    if (isEdit) delete payload.user;
    if (!payload.phone?.trim()) delete payload.phone; // blank = use the linked user's phone
    try {
      const res = isEdit ? await driverService.update(driver._id, payload) : await driverService.create(payload);
      draft.clear(); // saved on the server - the draft is no longer needed
      // Then apply file changes (a new driver gets its files right after it is created)
      if (files.dirty) {
        try {
          await files.commit(res.data._id, driverService);
        } catch (fileErr) {
          toast.error(`${isEdit ? 'Driver saved' : 'Driver registered'}, but the files were not all saved: ${getErrorMessage(fileErr)}`);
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
      if (!Object.keys(fe).length) toast.error(getErrorMessage(err));
    }
  };

  return (
    <MotionModal
      open={open}
      onClose={onClose}
      size="lg"
      closeDisabled={isSubmitting}
      title={isEdit ? `Edit ${driver.fullName}` : 'Register driver'}
      footer={
        <>
          <Button variant="secondary" onClick={cancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="driver-form" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Register driver'}
          </Button>
        </>
      }
    >
      <form id="driver-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {restored && <DraftNotice onDiscard={discardDraft} />}
        {!isEdit && (
          <FormField label="User account" htmlFor="d-user" required error={errors.user?.message} hint="The driver signs in with this account. Create the user in User Management first.">
            <Select
              id="d-user"
              error={errors.user}
              placeholder={users.length ? 'Select a user…' : 'No unlinked active users'}
              options={users.map((u) => ({ value: u._id, label: `${u.name} · ${u.email}` }))}
              {...register('user', { required: 'Select the user account' })}
            />
          </FormField>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {isEdit && (
            <FormField label="Full name" htmlFor="d-name">
              <Input id="d-name" {...register('fullName')} />
            </FormField>
          )}
          <FormField label="Phone" htmlFor="d-phone" required={phoneRequired} error={errors.phone?.message} hint={phoneHint}>
            <Input id="d-phone" type="tel" error={errors.phone} {...register('phone', {
                validate: (val) => {
                  if (!val?.trim()) return phoneRequired ? 'Phone number is required' : true;
                  return /^[0-9+\-\s()]{7,20}$/.test(val.trim()) || 'Enter 7-20 digits (spaces, +, - and brackets allowed)';
                },
              })} />
          </FormField>
          <FormField label="Licence number" htmlFor="d-lic" required error={errors.licenseNumber?.message}>
            <Input id="d-lic" className="uppercase" error={errors.licenseNumber} {...register('licenseNumber', { required: 'Required', minLength: { value: 5, message: 'At least 5 characters' } })} />
          </FormField>
          <FormField label="Licence expiry" htmlFor="d-exp" required error={errors.licenseExpiryDate?.message} hint="Expired licences block trip assignment">
            <Input id="d-exp" type="date" error={errors.licenseExpiryDate} {...register('licenseExpiryDate', { required: 'Required' })} />
          </FormField>
          <FormField label="Availability" htmlFor="d-status" hint="“On trip” is set automatically from trips">
            <Select id="d-status" options={[{ value: 'available', label: 'Available' }, { value: 'on_leave', label: 'On leave' }]} {...register('status')} />
          </FormField>
          <FormField label="Emergency contact" htmlFor="d-emer">
            <Input id="d-emer" {...register('emergencyContact')} />
          </FormField>
        </div>
        <FormField label="Address" htmlFor="d-addr">
          <Input id="d-addr" {...register('address')} />
        </FormField>
        <div>
          <p className="mb-2 text-xs font-medium tracking-wide text-muted">
            Licence classes <span className="text-accent">*</span>
          </p>
          <div className="flex flex-wrap gap-4">
            {(settings?.licenceClasses || []).map((c) => (
              <Checkbox key={c} label={c} checked={classes.includes(c)} onChange={(on) => toggleClass(c, on)} />
            ))}
          </div>
        </div>

        <AttachmentManager
          id="driver-files"
          title="Attachments"
          hint="Licence scan (front & back), ID proof, photo – images, PDF, Word or Excel"
          emptyText="No files attached yet."
          existing={files.visible}
          files={files.files}
          onFilesChange={files.setFiles}
          onRemoveExisting={files.removeExisting}
          fetchBlob={isEdit ? (att) => driverService.attachmentBlob(driver._id, att._id) : undefined}
        />
      </form>
    </MotionModal>
  );
}
