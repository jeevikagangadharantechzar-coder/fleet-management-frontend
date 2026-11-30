import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { modalBackdrop, modalEnter } from '../../utils/motion';

const SIZES = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' };

// Modal with a blurred backdrop and a depth entrance (tilts forward into place).
export default function MotionModal({
  open,
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  closeDisabled = false,
}) {
  const isVisible = Boolean(open ?? isOpen);

  useEffect(() => {
    if (!isVisible) return undefined;
    const onKey = (e) => e.key === 'Escape' && !closeDisabled && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isVisible, onClose, closeDisabled]);

  return createPortal(
    <AnimatePresence>
      {isVisible && (
        <div className="fixed inset-0 z-50 flex items-end justify-center [perspective:1200px] sm:items-center sm:p-4">
          <motion.div
            variants={modalBackdrop}
            initial="hidden"
            animate="show"
            exit="exit"
            className="absolute inset-0 bg-abyss/70 backdrop-blur-md"
            onClick={() => !closeDisabled && onClose()}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            variants={modalEnter}
            initial="hidden"
            animate="show"
            exit="exit"
            className={`edge-light relative flex max-h-[92vh] w-full flex-col overflow-clip rounded-t-3xl border border-line-strong bg-gradient-to-b from-elevated to-surface shadow-[0_40px_80px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(56,189,248,0.08)] sm:rounded-3xl ${SIZES[size]}`}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">{title}</h2>
                {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={closeDisabled}
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-white/5 hover:text-ink disabled:opacity-40"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line bg-deep px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
