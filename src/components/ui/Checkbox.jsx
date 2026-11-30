import { motion } from 'motion/react';
import { Check, Minus } from 'lucide-react';

/*
 * Accessible checkbox (reusable). `indeterminate` shows a dash for a
 * partially-selected group.
 *   <Checkbox checked={on} onChange={(next) => ...} label="View users" description="…" />
 */
export default function Checkbox({ checked, indeterminate = false, onChange, label, description, disabled = false, className = '' }) {
  const on = checked || indeterminate;
  return (
    // `relative` keeps the sr-only input inside this row. Without it the input is positioned against the
    // nearest positioned ancestor (e.g. a modal), and focusing it on click scrolls that whole container.
    <label className={`group relative flex items-start gap-3 ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${className}`}>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={!!checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
        ref={(el) => el && (el.indeterminate = indeterminate)}
      />
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent/60 ${
          on ? 'border-accent bg-accent/90 text-abyss' : 'border-line-strong bg-white/[0.03] group-hover:border-accent/60'
        }`}
      >
        {on && (
          <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 22 }}>
            {indeterminate && !checked ? <Minus className="h-3 w-3" strokeWidth={3} /> : <Check className="h-3 w-3" strokeWidth={3} />}
          </motion.span>
        )}
      </span>
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block text-sm text-ink">{label}</span>}
          {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
        </span>
      )}
    </label>
  );
}
