import { AlertTriangle } from 'lucide-react';
import MotionModal from '../cinematic/MotionModal';
import Button from './Button';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  variant = 'danger',
  loading = false,
}) {
  const danger = variant === 'danger';
  return (
    <MotionModal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      closeDisabled={loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={variant} onClick={onConfirm} loading={loading}>
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
            danger
              ? 'border-red-400/25 bg-red-400/10 text-red-300 shadow-[0_0_24px_-6px_rgba(239,68,68,0.6)]'
              : 'border-sky-400/25 bg-sky-400/10 text-sky-300 shadow-[0_0_24px_-6px_rgba(56,189,248,0.6)]'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="pt-1 text-sm leading-relaxed text-muted">{message}</p>
      </div>
    </MotionModal>
  );
}
