import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import MotionModal from './cinematic/MotionModal';
import Button from './ui/Button';
import { FormField, Input } from './ui/FormField';
import authService from '../services/authService';
import { getErrorMessage, getFieldErrors } from '../services/api';
import { setToken } from '../utils/storage';
import { userUpdated } from '../features/auth/authSlice';
import { PASSWORD_RULES } from '../utils/constants';

export default function ChangePasswordModal({ open, onClose }) {
  const dispatch = useDispatch();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();

  const close = () => {
    reset();
    onClose();
  };

  const onSubmit = async ({ currentPassword, newPassword }) => {
    try {
      const res = await authService.changePassword({ currentPassword, newPassword });
      // The server invalidates old tokens, so store the fresh one.
      setToken(res.data.token);
      dispatch(userUpdated(res.data.user));
      toast.success(res.message);
      close();
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) => setError(field, { message }));
      if (!Object.keys(fieldErrors).length) toast.error(getErrorMessage(err));
    }
  };

  return (
    <MotionModal
      open={open}
      onClose={close}
      title="Change password"
      size="sm"
      closeDisabled={isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="change-password-form" loading={isSubmitting}>
            Update password
          </Button>
        </>
      }
    >
      <form id="change-password-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label="Current password" required error={errors.currentPassword?.message}>
          <Input type="password" autoComplete="current-password" error={errors.currentPassword} {...register('currentPassword', { required: 'Current password is required' })} />
        </FormField>
        <FormField label="New password" required error={errors.newPassword?.message} hint="8+ characters with upper, lower case and a number">
          <Input type="password" autoComplete="new-password" error={errors.newPassword} {...register('newPassword', PASSWORD_RULES)} />
        </FormField>
        <FormField label="Confirm new password" required error={errors.confirmPassword?.message}>
          <Input
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword}
            {...register('confirmPassword', {
              validate: (v) => v === watch('newPassword') || 'Passwords do not match',
            })}
          />
        </FormField>
      </form>
    </MotionModal>
  );
}
