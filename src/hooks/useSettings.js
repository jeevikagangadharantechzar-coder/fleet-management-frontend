import { useEffect, useState } from 'react';
import settingsService from '../services/settingsService';

/*
 * Company settings (option lists, thresholds) loaded from the API and shared
 * across components. Cached for the session; call refreshSettings() after a
 * change in the Settings page.
 *   const settings = useSettings();   // null while loading
 */
let cache = null;
let inflight = null;
const listeners = new Set();

function load(force = false) {
  if (cache && !force) return Promise.resolve(cache);
  if (!inflight || force) {
    inflight = settingsService
      .get()
      .then((s) => {
        cache = s;
        listeners.forEach((fn) => fn(s));
        return s;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function refreshSettings() {
  return load(true);
}

export default function useSettings() {
  const [settings, setSettings] = useState(cache);
  useEffect(() => {
    listeners.add(setSettings);
    load().then(setSettings).catch(() => {});
    return () => listeners.delete(setSettings);
  }, []);
  return settings;
}

// Formats an amount in the company currency.
export function money(value, currency = cache?.company?.currency || 'INR') {
  if (value == null || Number.isNaN(Number(value))) return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${currency} ${Number(value).toFixed(2)}`;
  }
}
