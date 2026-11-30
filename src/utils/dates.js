// Local-calendar date helpers (toISOString alone would shift days in non-UTC zones).

/** Date → 'YYYY-MM-DD' in the user's own time zone. */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 'YYYY-MM-DD' → Date at local midnight. */
export const fromKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Shift a 'YYYY-MM-DD' key by whole days. */
export const shiftDay = (key, by) => {
  const d = fromKey(key);
  d.setDate(d.getDate() + by);
  return dayKey(d);
};

/** First / last instant of a local day, as ISO strings for the API. */
export const startOfDayISO = (key) => fromKey(key).toISOString();
export const endOfDayISO = (key) => {
  const d = fromKey(key);
  d.setDate(d.getDate() + 1);
  d.setMilliseconds(-1);
  return d.toISOString();
};

/** ISO instant → local 'YYYY-MM-DD' (for showing an API value in a date input). */
export const isoToDayKey = (iso) => (iso ? dayKey(new Date(iso)) : '');
