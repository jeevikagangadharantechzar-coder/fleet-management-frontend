import { useCallback, useMemo } from 'react';
import useAuth from './useAuth';

/*
 * Keeps an unsaved form in localStorage, so closing the modal by clicking
 * outside it, or refreshing the page, does not lose what was typed.
 *
 *   const draft = useFormDraft('vehicle:new');
 *   draft.save({ values });   draft.load();   draft.clear();
 *
 * Drafts are stored per logged-in user and expire after DRAFT_TTL_DAYS.
 * Selected files cannot be stored (browsers do not allow it).
 */
const PREFIX = 'fleetpro:draft:';
const DRAFT_TTL_DAYS = 7;

const storageKey = (userId, name) => (userId && name ? `${PREFIX}${userId}:${name}` : null);

function read(key) {
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (Date.now() - (data.savedAt || 0) > DRAFT_TTL_DAYS * 86400000) {
      localStorage.removeItem(key);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

// For pages: is there an unsaved draft for this form? (used to reopen it after a refresh)
export function hasFormDraft(userId, name) {
  return !!read(storageKey(userId, name));
}

export default function useFormDraft(name) {
  const { user } = useAuth();
  const key = storageKey(user?._id, name);

  const load = useCallback(() => read(key), [key]);
  const save = useCallback(
    (data) => {
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify({ ...data, savedAt: Date.now() }));
      } catch {
        /* storage full or blocked - the form still works, just without a draft */
      }
    },
    [key],
  );
  const clear = useCallback(() => {
    if (key) localStorage.removeItem(key);
  }, [key]);

  return useMemo(() => ({ load, save, clear }), [load, save, clear]);
}
