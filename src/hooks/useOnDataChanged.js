import { useEffect, useRef } from 'react';
import { onDataChanged, onReconnect } from '../services/socket';

/*
 * Run `handler` when the server announces (WebSocket) that records of one of
 * `entities` changed, or when a lost connection is restored. Use it in pages
 * that load their own data instead of polling:
 *   useOnDataChanged(['trips'], fetchTrips);
 * Omit `entities` (null) to react to any change.
 */
export default function useOnDataChanged(entities, handler) {
  const ref = useRef(handler);
  ref.current = handler;
  const key = entities?.join(',') || '';

  useEffect(() => {
    const run = () => ref.current?.();
    const offChange = onDataChanged(key ? key.split(',') : null, run);
    const offReconnect = onReconnect(run);
    return () => {
      offChange();
      offReconnect();
    };
  }, [key]);
}
