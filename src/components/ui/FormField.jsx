import { forwardRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';

// Wraps any input with a label, required marker and an animated error message.
export function FormField({ label, error, required, hint, htmlFor, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium tracking-wide text-muted">
          {label}
          {required && <span className="ml-0.5 text-accent">*</span>}
        </label>
      )}
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p
            key="error"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-1.5 text-xs text-red-300"
          >
            {error}
          </motion.p>
        ) : (
          hint && (
            <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-1.5 text-xs text-faint">
              {hint}
            </motion.p>
          )
        )}
      </AnimatePresence>
    </div>
  );
}

// forwardRef lets React Hook Form's register() attach to the native element.
export const Input = forwardRef(function Input({ error, className = '', ...props }, ref) {
  return <input ref={ref} className={`form-input ${error ? 'form-input-error' : ''} ${className}`} {...props} />;
});

export const Select = forwardRef(function Select({ error, options = [], placeholder, className = '', children, ...props }, ref) {
  return (
    <select ref={ref} className={`form-input ${error ? 'form-input-error' : ''} ${className}`} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea({ error, rows = 3, className = '', ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={`form-input ${error ? 'form-input-error' : ''} ${className}`} {...props} />;
});

export default FormField;
