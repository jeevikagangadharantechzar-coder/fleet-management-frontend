import { motion } from 'motion/react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { EASE_OUT } from '../../../utils/motion';
import ChartTooltip from './ChartTooltip';
import AnimatedCounter from '../../../components/cinematic/AnimatedCounter';
import { VEHICLE_STATUS_META } from '../../../utils/constants';

const TRACK = 'rgba(148,163,184,0.12)';
const SURFACE = '#101b2d';

// Donut of vehicles by status with a legend that also carries counts and
// percentages, so status is never identified by colour alone.
export default function FleetStatusChart({ data = [] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const slices = data.map((d) => ({ ...d, name: VEHICLE_STATUS_META[d.status]?.label || d.status }));

  return (
    <div className="flex h-full flex-col items-center gap-5 sm:flex-row lg:flex-col">
      <div className="relative h-[190px] w-[190px] shrink-0">
        {/* Instrument rings: outer tick ring sweeps in, track ring draws itself */}
        <svg viewBox="0 0 190 190" className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
          <motion.circle
            cx="95"
            cy="95"
            r="94"
            fill="none"
            stroke="rgba(56,189,248,0.35)"
            strokeWidth="3"
            strokeDasharray="1 7"
            initial={{ rotate: -150, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 1.6, ease: EASE_OUT }}
            style={{ originX: '95px', originY: '95px' }}
          />
          <motion.circle
            cx="95"
            cy="95"
            r="77"
            fill="none"
            stroke={TRACK}
            strokeWidth="22"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.3, ease: EASE_OUT }}
            transform="rotate(-90 95 95)"
          />
        </svg>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            {total === 0 ? null : (
              <Pie
                data={slices.filter((s) => s.count > 0)}
                dataKey="count"
                nameKey="name"
                innerRadius={66}
                outerRadius={88}
                paddingAngle={2}
                cornerRadius={4}
                stroke={SURFACE}
                strokeWidth={2}
                startAngle={90}
                endAngle={-270}
                animationDuration={1400}
                animationEasing="ease-out"
              >
                {slices
                  .filter((s) => s.count > 0)
                  .map((s) => (
                    <Cell key={s.status} fill={VEHICLE_STATUS_META[s.status]?.color} />
                  ))}
              </Pie>
            )}
            {total > 0 && <Tooltip content={<ChartTooltip />} />}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <AnimatedCounter value={total} className="font-display text-3xl font-semibold text-ink" />
          <span className="text-[11px] tracking-[0.15em] text-muted uppercase">Vehicles</span>
        </div>
      </div>

      <ul className="w-full min-w-0 space-y-1">
        {slices.map((s) => {
          const pct = total ? Math.round((s.count / total) * 100) : 0;
          return (
            <li key={s.status} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-white/[0.03]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: VEHICLE_STATUS_META[s.status]?.color }} />
              <span className="flex-1 truncate text-muted">{s.name}</span>
              <span className="tabular font-medium text-ink">{s.count}</span>
              <span className="tabular w-10 text-right text-xs text-faint">{pct}%</span>
            </li>
          );
        })}
        {total === 0 && <li className="px-2 pt-2 text-xs text-faint">No vehicles registered yet.</li>}
      </ul>
    </div>
  );
}
