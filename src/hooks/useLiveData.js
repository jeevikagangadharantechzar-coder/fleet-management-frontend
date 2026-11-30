import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api';
import { onDataChanged, onReconnect } from '../services/socket';

/*
 * Loads data from an API call and keeps it fresh (reusable for any live view).
 *   const { data, loading, refreshing, error, reload } = useLiveData(dashboardService.admin, { entities: ['trips'] });
 * - Loads once, then reloads only when the server announces over WebSocket that
 *   records of one of `entities` changed (omit = any change), or after a lost
 *   connection returns. No timed polling.
 * - `reload()` refreshes on demand (e.g. a Refresh button or after an action).
 * - `key`: when it changes (e.g. a selected date or filter) the data is fetched again.
 */
export default function useLiveData(fetcher, { entities, errorMessage = 'Failed to load data', key } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  const load = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        setData(await fetchRef.current());
        setError(null);
      } catch (err) {
        setError(getErrorMessage(err, errorMessage));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [errorMessage],
  );

  useEffect(() => {
    load();
  }, [load, key]);

  const entityKey = entities?.join(',') || '';
  useEffect(() => {
    const quiet = () => load();
    const offChange = onDataChanged(entityKey ? entityKey.split(',') : null, quiet);
    const offReconnect = onReconnect(quiet);
    return () => {
      offChange();
      offReconnect();
    };
  }, [load, entityKey]);

  return { data, loading, refreshing, error, reload: () => load(true) };
}
