import { useCallback, useEffect, useRef, useState } from 'react';
import useDebounce from './useDebounce';
import { getErrorMessage } from '../services/api';
import { onDataChanged, onReconnect } from '../services/socket';

/*
 * Paginated, filterable list backed by an API call (reusable for every module).
 *   const list = useResourceList(vehicleService.list, { initialFilters: { status: '' }, entities: ['vehicles', 'trips'] });
 *   list.rows, list.meta, list.loading, list.error, list.reload()
 *   list.search / list.setSearch, list.filters / list.setFilter(key, value) / list.setFilters({ ...several }), list.page / list.setPage
 * The fetcher receives { page, limit, search, ...filters } and must resolve to { data, meta }.
 * No polling: the list reloads only when the server announces (WebSocket) that
 * records of one of `entities` changed, or after a lost connection returns.
 */
export default function useResourceList(fetcher, { initialFilters = {}, limit = 10, entities } = {}) {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);
      try {
        const params = { page, limit, ...(debounced && { search: debounced }) };
        Object.entries(filters).forEach(([k, v]) => v !== '' && v != null && (params[k] = v));
        const res = await fetchRef.current(params);
        setRows(res.data || []);
        setMeta(res.meta || null);
        setError(null);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load data'));
      } finally {
        setLoading(false);
      }
    },
    [page, limit, debounced, filters],
  );

  useEffect(() => {
    load();
  }, [load]);

  // Back to page 1 whenever the search or filters change
  useEffect(() => setPage(1), [debounced, filters]);

  const entityKey = entities?.join(',') || '';
  useEffect(() => {
    const quiet = () => load(true);
    const offChange = onDataChanged(entityKey ? entityKey.split(',') : null, quiet);
    const offReconnect = onReconnect(quiet);
    return () => {
      offChange();
      offReconnect();
    };
  }, [load, entityKey]);

  const setFilter = useCallback((key, value) => setFilters((f) => ({ ...f, [key]: value })), []);
  const mergeFilters = useCallback((next) => setFilters((f) => ({ ...f, ...next })), []);

  return { rows, meta, loading, error, reload: () => load(true), search, setSearch, filters, setFilter, setFilters: mergeFilters, page, setPage };
}
