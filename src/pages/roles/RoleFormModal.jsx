import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import { FormField, Input } from '../../components/ui/FormField';
import roleService from '../../services/roleService';
import { getErrorMessage, getFieldErrors } from '../../services/api';

// Create (role = null) or edit a role's name/description. Permissions are
// granted separately in the Permissions modal.
export default function RoleFormModal({ open, role, onClose, onSaved }) {
  const isEdit = !!role;
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: '', description: '' } });

  useEffect(() => {
    if (open) reset({ name: role?.name || '', description: role?.description || '' });
  }, [open, role, reset]);

  const onSubmit = async (values) => {
    try {
      const payload = { description: values.description };
      if (!role?.isSystem) payload.name = values.name;
      const res = isEdit ? await roleService.update(role._id, payload) : await roleService.create({ ...payload, name: values.name, permissions: [] });
      toast.success(res.message);
      onSaved(res.data, !isEdit);
      onClose();
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field, { message }));
      if (err.response?.status === 409) setError('name', { message: 'A role with this name already exists' });
      else if (!Object.keys(fieldErrors).length) toast.error(getErrorMessage(err));
    }
  };

  return (
    <MotionModal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit role' : 'Add new role'}
      closeDisabled={isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="role-form" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create role'}
          </Button>
        </>
      }
    >
      <form id="role-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label="Role name" htmlFor="role-name" required error={errors.name?.message} hint={role?.isSystem ? 'Built-in role names cannot be changed.' : undefined}>
          <Input
            id="role-name"
            placeholder="e.g. Regional Supervisor"
            disabled={role?.isSystem}
            error={errors.name}
            {...register('name', {
              required: 'Role name is required',
              minLength: { value: 2, message: 'At least 2 characters' },
              maxLength: { value: 50, message: 'At most 50 characters' },
            })}
          />
        </FormField>
        <FormField label="Description" htmlFor="role-description" error={errors.description?.message}>
          <Input
            id="role-description"
            placeholder="What this role is responsible for"
            error={errors.description}
            {...register('description', { maxLength: { value: 200, message: 'At most 200 characters' } })}
          />
        </FormField>
        {!isEdit && <p className="text-xs text-muted">The new role starts with no permissions. Grant them next with “Permissions”.</p>}
      </form>
    </MotionModal>
  );
}
