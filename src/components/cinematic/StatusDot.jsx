const COLORS = {
  green: 'bg-success',
  amber: 'bg-warning',
  red: 'bg-danger',
  sky: 'bg-accent',
  gray: 'bg-faint',
};

// Small live indicator; `pulse` adds an expanding ring (disabled by reduced motion via CSS).
export default function StatusDot({ color = 'green', pulse = false, className = '' }) {
  return (
    <span className={`relative inline-flex h-2 w-2 shrink-0 ${className}`} aria-hidden="true">
      {pulse && <span className={`absolute inset-0 animate-pulse-ring rounded-full ${COLORS[color]}`} />}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${COLORS[color]}`} />
    </span>
  );
}
