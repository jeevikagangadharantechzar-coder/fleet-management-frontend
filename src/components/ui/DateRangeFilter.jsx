import { CalendarRange, X } from 'lucide-react';
import { endOfDayISO, isoToDayKey, startOfDayISO } from '../../utils/dates';

/*
 * Reusable From – To date filter for list pages.
 *   <DateRangeFilter from={list.filters.from} to={list.filters.to}
 *                    onChange={(from, to) => list.setFilters({ from, to })} />
 * Values are ISO instants covering whole LOCAL days (from = 00:00, to = 23:59:59.999),
 * which every list endpoint accepts as ?from=&to=. Empty string = no limit.
 */
export default function DateRangeFilter({ from = '', to = '', onChange, label = 'Date', className = '' }) {
  const fromDay = isoToDayKey(from);
  const toDay = isoToDayKey(to);
  const set = (nextFrom, nextTo) => onChange(nextFrom ? startOfDayISO(nextFrom) : '', nextTo ? endOfDayISO(nextTo) : '');
  const input =
    'min-w-0 flex-1 bg-transparent text-sm text-ink focus:outline-none [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60';

  return (
    <div className={`flex items-center gap-2 rounded-xl border border-line bg-deep px-3 py-2 transition-colors focus-within:border-accent/60 flex-[2_1_18rem] ${className}`}>
      <CalendarRange className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
      <input type="date" value={fromDay} max={toDay || undefined} onChange={(e) => set(e.target.value, toDay)} aria-label={`${label} from`} className={input} />
      <span className="text-xs text-faint">to</span>
      <input type="date" value={toDay} min={fromDay || undefined} onChange={(e) => set(fromDay, e.target.value)} aria-label={`${label} to`} className={input} />
      {(fromDay || toDay) && (
        <button type="button" onClick={() => onChange('', '')} className="rounded-md p-0.5 text-faint transition-colors hover:text-ink" aria-label="Clear dates">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
