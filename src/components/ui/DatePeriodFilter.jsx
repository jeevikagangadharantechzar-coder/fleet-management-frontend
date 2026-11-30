import { X } from 'lucide-react';
import { Input, Select } from './FormField';

/*
 * One date filter instead of a From / To range.
 * The user picks a period type (Day, Month or Year) and a single value.
 *
 *   value:    { mode: 'day' | 'month' | 'year', value: 'YYYY-MM-DD' | 'YYYY-MM' | 'YYYY' | '' }
 *   onChange: called with the next value object
 *
 * Use periodToRange(value) to get { from, to } as 'YYYY-MM-DD' strings for the API.
 * An empty value gives { from: '', to: '' } (the caller decides what "no filter" means).
 */

const pad = (n) => String(n).padStart(2, '0');
const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function defaultPeriod(mode = 'month', date = new Date()) {
  if (mode === 'day') return { mode, value: localDay(date) };
  if (mode === 'year') return { mode, value: String(date.getFullYear()) };
  return { mode: 'month', value: `${date.getFullYear()}-${pad(date.getMonth() + 1)}` };
}

export function periodToRange({ mode, value } = {}) {
  if (!value) return { from: '', to: '' };
  if (mode === 'day') return { from: value, to: value };
  if (mode === 'year') return { from: `${value}-01-01`, to: `${value}-12-31` };
  const [y, m] = value.split('-').map(Number);
  const last = new Date(y, m, 0).getDate(); // day 0 of next month = last day of this month
  return { from: `${value}-01`, to: `${value}-${pad(last)}` };
}

export function periodLabel({ mode, value } = {}) {
  if (!value) return '';
  if (mode === 'day') return new Date(`${value}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  if (mode === 'year') return value;
  return new Date(`${value}-01T00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

const MODES = [
  { value: 'day', label: 'Day' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

export default function DatePeriodFilter({ value, onChange, years = 6, id = 'period', className = '' }) {
  const thisYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: years }, (_, i) => ({ value: String(thisYear - i), label: String(thisYear - i) }));

  // Switching type keeps the same point in time: today if the current period
  // contains today, otherwise the start of the selected period.
  const switchMode = (mode) => {
    if (mode === value.mode) return;
    const today = localDay(new Date());
    const { from, to } = periodToRange(value);
    const base = !value.value || (from <= today && today <= to) ? new Date() : new Date(`${from}T00:00`);
    onChange(defaultPeriod(mode, base));
  };

  const set = (v) => onChange({ ...value, value: v });

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <div role="radiogroup" aria-label="Period type" className="flex rounded-xl border border-line bg-deep p-1">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={value.mode === m.value}
            onClick={() => switchMode(m.value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              value.mode === m.value ? 'bg-accent/15 text-sky-200' : 'text-muted hover:text-ink'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="relative">
        {value.mode === 'day' && <Input id={id} type="date" aria-label="Day" value={value.value} onChange={(e) => set(e.target.value)} className={value.value ? 'pr-9' : ''} />}
        {value.mode === 'month' && <Input id={id} type="month" aria-label="Month" value={value.value} onChange={(e) => set(e.target.value)} className={value.value ? 'pr-9' : ''} />}
        {value.mode === 'year' && (
          <Select id={id} aria-label="Year" value={value.value} onChange={(e) => set(e.target.value)} options={yearOptions} placeholder="Select year" className={value.value ? 'pr-9' : ''} />
        )}
        {value.value && (
          <button
            type="button"
            onClick={() => set('')}
            aria-label="Clear date filter"
            title="Clear date filter"
            className={`absolute top-1/2 -translate-y-1/2 rounded p-1 text-faint transition-colors hover:bg-white/5 hover:text-ink ${value.mode === 'year' ? 'right-7' : 'right-2.5'}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
