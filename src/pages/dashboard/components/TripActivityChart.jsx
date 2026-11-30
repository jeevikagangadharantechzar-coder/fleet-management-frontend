import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { SERIES } from '../../../utils/constants';

const AXIS = { fill: '#64748b', fontSize: 11 };
const dayLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });
const fullDay = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'short' });

export const TRIP_SERIES = [
  { key: 'created', name: 'Trips created', color: SERIES[0] },
  { key: 'completed', name: 'Trips completed', color: SERIES[1] },
];

export function TripActivityLegend() {
  return (
    <div className="flex items-center gap-4 text-xs text-muted">
      {TRIP_SERIES.map((s) => (
        <span key={s.key} className="flex items-center gap-1.5">
          <span className="h-[3px] w-3.5 rounded-full" style={{ background: s.color }} />
          {s.name}
        </span>
      ))}
    </div>
  );
}

export default function TripActivityChart({ data = [] }) {
  const empty = data.every((d) => d.created === 0 && d.completed === 0);

  return (
    <div className="relative h-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <defs>
            {TRIP_SERIES.map((s) => (
              <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.08)" />
          <XAxis dataKey="date" tickFormatter={dayLabel} tick={AXIS} axisLine={false} tickLine={false} dy={8} />
          <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={40} domain={[0, (max) => Math.max(4, max)]} />
          <Tooltip
            content={<ChartTooltip labelFormatter={fullDay} />}
            cursor={{ stroke: 'rgba(148,163,184,0.35)', strokeDasharray: '4 4' }}
          />
          {TRIP_SERIES.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2}
              fill={`url(#fill-${s.key})`}
              dot={false}
              activeDot={{ r: 5, stroke: '#101b2d', strokeWidth: 2 }}
              animationDuration={1600} animationEasing="ease-in-out"
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
      {empty && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">No trips in the last 7 days</p>
        </div>
      )}
    </div>
  );
}
