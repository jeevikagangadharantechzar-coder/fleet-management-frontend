import { useCallback, useEffect, useState } from 'react';
import notificationService from '../services/notificationService';
import { onReconnect, onSocket } from '../services/socket';

/*
 * Live notifications for the signed-in user (reusable: bell, notifications page, ...).
 *   const { items, unreadCount, loading, markRead, markAllRead, reload } = useNotifications({ limit: 20, onNew });
 *
 * Loads the list once, then stays current through WebSocket pushes – no polling
 * and no follow-up requests (events carry the data and the unread count).
 * Only after a lost connection returns does it reload once, to catch up.
 */
export default function useNotifications({ limit = 20, onNew } = {}) {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      const data = await notificationService.getNotifications(limit);
      setItems(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setError(null);
    } catch {
      setError('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const offs = [
      onSocket('notification:new', (doc) => {
        setItems((prev) => (prev.some((n) => n._id === doc._id) ? prev : [doc, ...prev].slice(0, limit)));
        setUnreadCount((c) => c + 1);
        onNew?.(doc);
      }),
      onSocket('notification:read', ({ id, unreadCount: count }) => {
        setItems((prev) => prev.map((n) => (n._id === id && !n.isRead ? { ...n, isRead: true } : n)));
        if (typeof count === 'number') setUnreadCount(count);
      }),
      onSocket('notification:read-all', () => {
        setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }),
      onReconnect(reload), // only after a dropped connection comes back
    ];
    return () => offs.forEach((off) => off());
  }, [limit, onNew, reload]);

  const markRead = useCallback(async (id) => {
    await notificationService.markAsRead(id);
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    await notificationService.markAllAsRead();
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  return { items, unreadCount, loading, error, markRead, markAllRead, reload };
}
