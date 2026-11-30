import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { SERIES } from '../../../utils/constants';
import { formatCurrency } from '../../../utils/format';

const AXIS = { fill: '#64748b', fontSize: 11 };
const monthLabel = (key) => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' });
const monthFull = (key) => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

// Approved expenses per month (single series: the panel title names it, no legend).
export default function MonthlyExpensesChart({ data = [] }) {
  const empty = data.every((d) => d.total === 0);

  return (
    <div className="relative h-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -4, bottom: 0 }} barCategoryGap="28%">
          <defs>
            <linearGradient id="fill-expense" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={SERIES[0]} stopOpacity={1} />
              <stop offset="100%" stopColor={SERIES[0]} stopOpacity={0.55} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.08)" />
          <XAxis dataKey="month" tickFormatter={monthLabel} tick={AXIS} axisLine={false} tickLine={false} dy={8} />
          <YAxis
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            width={56}
            tickFormatter={(v) => formatCurrency(v, { compact: true })}
            domain={[0, (max) => Math.max(1000, max)]}
          />
          <Tooltip
            content={<ChartTooltip labelFormatter={monthFull} valueFormatter={(v) => formatCurrency(v)} />}
            cursor={{ fill: 'rgba(148,163,184,0.06)' }}
          />
          <Bar dataKey="total" name="Approved" fill="url(#fill-expense)" radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={1300} animationEasing="ease-out" />
        </BarChart>
      </ResponsiveContainer>
      {empty && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">No approved expenses yet</p>
        </div>
      )}
    </div>
  );
}
