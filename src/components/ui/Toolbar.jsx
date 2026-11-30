import { Search, X } from 'lucide-react';
import { Input, Select } from './FormField';

/*
 * Reusable list toolbar: a search box, any number of filter selects, and extra
 * controls as children (e.g. <DateRangeFilter>). Wraps to fit any screen.
 *   <Toolbar search={list.search} onSearch={list.setSearch} placeholder="Search…"
 *            filters={[{ key: 'status', placeholder: 'All statuses', options, value, onChange }]}
 *            extraActive={!!(list.filters.from || list.filters.to)}
 *            onClear={() => list.setFilters({ from: '', to: '' })}>
 *     <DateRangeFilter from={list.filters.from} to={list.filters.to} onChange={(from, to) => list.setFilters({ from, to })} />
 *   </Toolbar>
 *
 * "Clear filters" appears whenever the search box, a filter select or an extra
 * filter (extraActive) is set. It empties the search and every select, then calls
 * onClear so the page can reset its own extra filters.
 */
export default function Toolbar({ search, onSearch, placeholder = 'Search...', filters = [], extraActive = false, onClear, children }) {
  const active = !!search?.trim() || filters.some((f) => f.value) || extraActive;
  const clearAll = () => {
    if (search) onSearch?.('');
    filters.forEach((f) => f.value && f.onChange(''));
    onClear?.();
  };

  return (
    <div className="flex flex-wrap gap-3 border-b border-line p-4 [&>*]:min-w-0">
      {onSearch && (
        <div className="group relative flex-[2_1_16rem]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-faint transition-colors duration-200 group-focus-within:text-accent" />
          <Input placeholder={placeholder} className={`pl-9 ${search ? 'pr-9' : ''}`} value={search} onChange={(e) => onSearch(e.target.value)} aria-label={placeholder} />
          {search && (
            <button
              type="button"
              onClick={() => onSearch('')}
              aria-label="Clear search"
              title="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-faint transition-colors hover:bg-white/5 hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
      {filters.map((f) => (
        <div key={f.key} className="flex-[1_1_10rem]">
          <Select aria-label={f.placeholder} placeholder={f.placeholder} options={f.options} value={f.value} onChange={(e) => f.onChange(e.target.value)} />
        </div>
      ))}
      {children}
      {active && (
        <button
          type="button"
          onClick={clearAll}
          className="flex h-[42px] shrink-0 items-center gap-1.5 self-end rounded-xl border border-line px-3 text-sm text-muted transition-colors hover:border-red-400/40 hover:bg-red-400/10 hover:text-red-200"
        >
          <X className="h-4 w-4" /> Clear filters
        </button>
      )}
    </div>
  );
}
