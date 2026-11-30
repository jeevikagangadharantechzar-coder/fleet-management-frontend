import { motion } from 'motion/react';
import { SPRING_SNAPPY } from '../../utils/motion';

/*
 * Segmented tabs (reusable). The active pill glides between options using the
 * same spring as the sidebar highlight.
 *   <Tabs tabs={[{ value, label, icon? }]} value={v} onChange={setV} layoutId="dash-tabs" />
 */
export default function Tabs({ tabs, value, onChange, layoutId = 'tabs-pill', className = '' }) {
  return (
    <div role="tablist" className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1 shadow-panel ${className}`}>
      {tabs.map(({ value: v, label, icon: Icon }) => {
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(v)}
            className={`relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              active ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-xl border border-accent/30 bg-gradient-to-r from-accent/15 to-accent-2/15 shadow-[0_0_24px_-8px_rgba(56,189,248,0.6)]"
              />
            )}
            {Icon && <Icon className={`relative h-4 w-4 ${active ? 'text-accent' : ''}`} />}
            <span className="relative whitespace-nowrap">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
