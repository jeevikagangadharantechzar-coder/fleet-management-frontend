import { motion, useTransform } from 'motion/react';
import FloatingCard from './FloatingCard';
import AnimatedCounter from './AnimatedCounter';
import usePointerParallax from '../../hooks/usePointerParallax';

export const ACCENTS = {
  sky: { rgb: '56,189,248', text: 'text-sky-300', chip: 'bg-sky-400/10 border-sky-400/30' },
  indigo: { rgb: '99,102,241', text: 'text-indigo-300', chip: 'bg-indigo-400/10 border-indigo-400/30' },
  green: { rgb: '34,197,94', text: 'text-green-300', chip: 'bg-green-400/10 border-green-400/30' },
  amber: { rgb: '245,158,11', text: 'text-amber-300', chip: 'bg-amber-400/10 border-amber-400/30' },
  red: { rgb: '239,68,68', text: 'text-red-300', chip: 'bg-red-400/10 border-red-400/30' },
  teal: { rgb: '45,212,191', text: 'text-teal-300', chip: 'bg-teal-400/10 border-teal-400/30' },
};

/*
 * KPI card on a FloatingCard.
 * - The icon lives on its own depth plane: it floats gently, drifts with the
 *   pointer (parallax), and pushes further forward when the card is hovered.
 * - The number counts up from zero once the card has assembled (`countDelay`).
 */
export default function AnimatedMetricCard({ label, value, icon: Icon, description, accent = 'sky', loading = false, countDelay = 0, index = 0 }) {
  const a = ACCENTS[accent];
  const { x, y, enabled } = usePointerParallax();
  const iconX = useTransform(x, (v) => v * 4);
  const iconY = useTransform(y, (v) => v * 4);

  return (
    <FloatingCard glow={a.rgb}>
      <div className="flex h-full flex-col p-4 [transform-style:preserve-3d] sm:p-5">
        <div className="flex items-start justify-between gap-2 [transform-style:preserve-3d] sm:gap-3">
          <p className="text-[11px] font-medium tracking-wide text-muted uppercase sm:text-xs">{label}</p>

          {/* Icon depth plane */}
          <span className="transition-transform duration-500 ease-out [transform-style:preserve-3d] group-hover/card:[transform:translateZ(28px)_scale(1.08)]">
            <motion.span
              style={enabled ? { x: iconX, y: iconY } : undefined}
              animate={enabled ? { y: [0, -3, 0], rotate: [0, -2, 0] } : undefined}
              transition={{ duration: 5 + (index % 3), repeat: Infinity, ease: 'easeInOut', delay: index * 0.4 }}
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:h-10 sm:w-10 ${a.chip} ${a.text}`}
            >
              <span className="absolute inset-0 rounded-xl" style={{ boxShadow: `0 0 26px -4px rgba(${a.rgb},0.6)` }} />
              <Icon className="relative h-5 w-5 transition-transform duration-500 group-hover/card:-rotate-6" />
            </motion.span>
          </span>
        </div>

        <div className="mt-3 font-display text-[1.75rem] font-semibold tracking-tight text-ink sm:text-[2rem]">
          {loading ? <span className="skeleton inline-block h-8 w-16 align-middle" /> : <AnimatedCounter value={value} delay={countDelay} />}
        </div>

        <p className="mt-1.5 min-h-[2rem] text-xs leading-relaxed text-muted">
          {loading ? <span className="skeleton inline-block h-3 w-28" /> : description}
        </p>
      </div>
    </FloatingCard>
  );
}
