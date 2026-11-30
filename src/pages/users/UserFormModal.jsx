import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import { FormField, Input, Select } from '../../components/ui/FormField';
import userService from '../../services/userService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { PASSWORD_RULES } from '../../utils/constants';

const EMPTY = { name: '', email: '', phone: '', role: '', password: '' };

// Create (user = null) or edit (user = existing record).
export default function UserFormModal({ open, onClose, onSaved, user, roleOptions }) {
  const isEdit = !!user;
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: EMPTY });

  useEffect(() => {
    if (open) {
      reset(isEdit ? { name: user.name, email: user.email, phone: user.phone || '', role: user.role } : EMPTY);
    }
  }, [open, isEdit, user, reset]);

  const onSubmit = async (values) => {
    try {
      const payload = { name: values.name, email: values.email, phone: values.phone, role: values.role };
      const res = isEdit
        ? await userService.update(user._id, payload)
        : await userService.create({ ...payload, password: values.password });
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field, { message }));
      if (err.response?.status === 409) setError('email', { message: 'This email is already registered' });
      if (!Object.keys(fieldErrors).length) toast.error(getErrorMessage(err));
    }
  };

  return (
    <MotionModal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit user' : 'Add new user'}
      closeDisabled={isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create user'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        <FormField label="Full name" required error={errors.name?.message} className="sm:col-span-2">
          <Input
            placeholder="e.g. Ravi Kumar"
            error={errors.name}
            {...register('name', {
              required: 'Name is required',
              minLength: { value: 2, message: 'At least 2 characters' },
              maxLength: { value: 100, message: 'At most 100 characters' },
            })}
          />
        </FormField>

        <FormField label="Email" required error={errors.email?.message}>
          <Input
            type="email"
            placeholder="name@company.com"
            error={errors.email}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
            })}
          />
        </FormField>

        <FormField label="Phone" error={errors.phone?.message}>
          <Input
            placeholder="+91 98765 43210"
            error={errors.phone}
            {...register('phone', {
              pattern: { value: /^[0-9+\-\s()]{7,20}$/, message: 'Enter a valid phone number' },
            })}
          />
        </FormField>

        <FormField label="Role" required error={errors.role?.message} className={isEdit ? 'sm:col-span-2' : ''}>
          <Select placeholder="Select role" options={roleOptions} error={errors.role} {...register('role', { required: 'Role is required' })} />
        </FormField>

        {!isEdit && (
          <FormField label="Password" required error={errors.password?.message} hint="8+ chars, upper & lower case, number">
            <Input type="password" autoComplete="new-password" error={errors.password} {...register('password', PASSWORD_RULES)} />
          </FormField>
        )}
      </form>
    </MotionModal>
  );
}
