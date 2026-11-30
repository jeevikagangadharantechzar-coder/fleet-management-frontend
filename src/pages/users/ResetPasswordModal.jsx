import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import { FormField, Input } from '../../components/ui/FormField';
import userService from '../../services/userService';
import { getErrorMessage } from '../../services/api';
import { PASSWORD_RULES } from '../../utils/constants';

export default function ResetPasswordModal({ open, onClose, user }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  useEffect(() => {
    if (open) reset({ password: '' });
  }, [open, reset]);

  const onSubmit = async ({ password }) => {
    try {
      const res = await userService.resetPassword(user._id, password);
      toast.success(res.message);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <MotionModal
      open={open}
      onClose={onClose}
      title="Reset password"
      size="sm"
      closeDisabled={isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="reset-password-form" loading={isSubmitting}>
            Reset password
          </Button>
        </>
      }
    >
      <form id="reset-password-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <p className="text-sm text-muted">
          Set a new password for <span className="font-medium text-ink">{user?.name}</span>. They will be signed out of all
          devices.
        </p>
        <FormField label="New password" required error={errors.password?.message} hint="8+ chars, upper & lower case, number">
          <Input type="password" autoComplete="new-password" error={errors.password} {...register('password', PASSWORD_RULES)} />
        </FormField>
      </form>
    </MotionModal>
  );
}
