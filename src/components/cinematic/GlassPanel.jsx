import { motion } from 'motion/react';

/*
 * Layer 3 – static content panel for lists, tables and forms (no tilt).
 * Optional header with icon, title, subtitle and an action slot.
 */
export default function GlassPanel({
  title,
  subtitle,
  icon: Icon,
  iconColor = 'text-accent',
  action,
  children,
  className = '',
  bodyClassName = 'p-5',
  bare = false, // no surface styling – used when a FloatingCard already provides the glass face
  ...motionProps
}) {
  return (
    <motion.section className={`${bare ? '' : 'glass-panel edge-light'} flex flex-col ${className}`} {...motionProps}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-deep/70 ${iconColor}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-ink">{title}</h2>
              {subtitle && <p className="mt-0.5 truncate text-xs text-muted">{subtitle}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      <div className={`flex-1 ${bodyClassName}`}>{children}</div>
    </motion.section>
  );
}
