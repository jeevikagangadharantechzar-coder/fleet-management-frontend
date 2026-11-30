import { Bell, BellOff, CheckCheck, Clock, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import useNotifications from '../../hooks/useNotifications';
import { formatDate } from '../../utils/format';

export default function NotificationsPage() {
  const navigate = useNavigate();
  // Live over WebSocket: new notifications appear here without refreshing.
  const { items: notifications, unreadCount, loading, error, markRead, markAllRead, reload } = useNotifications({ limit: 50 });

  const handleMarkRead = (id) => markRead(id).catch(() => toast.error('Failed to update notification'));
  const handleMarkAllRead = () =>
    markAllRead()
      .then(() => toast.success('All notifications marked as read'))
      .catch(() => toast.error('Failed to mark all as read'));
  const open = (n) => {
    if (!n.isRead) handleMarkRead(n._id);
    if (n.link) navigate(n.link);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        title="Notifications & Alerts"
        subtitle="Operational broadcasts, dispatch assignments, and approval updates"
        actions={
          unreadCount > 0 && (
            <Button variant="secondary" icon={CheckCheck} onClick={handleMarkAllRead}>
              Mark all read ({unreadCount})
            </Button>
          )
        }
      />

      <div className="rounded-2xl border border-line bg-surface p-4 shadow-panel edge-light">
        {loading ? (
          <div className="py-14 text-center text-sm text-muted">Loading notifications...</div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 py-14 text-sm text-muted">
            <p>{error}</p>
            <Button variant="secondary" size="sm" onClick={reload}>
              Retry
            </Button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center gap-2">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-deep/70 text-faint">
              <BellOff className="h-6 w-6" />
            </span>
            <p className="text-sm font-medium text-ink">No notifications yet</p>
            <p className="max-w-xs text-xs text-muted">
              You will receive operational notifications here when trips are assigned, approved, completed, or cancelled.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line/40">
            {notifications.map((notif) => (
              <div
                key={notif._id}
                className={`flex items-start justify-between gap-4 py-4 px-2 transition-colors rounded-xl ${
                  notif.isRead ? 'opacity-70 hover:opacity-100 hover:bg-white/[0.02]' : 'bg-white/[0.03]'
                }`}
              >
                <button type="button" onClick={() => open(notif)} className="flex flex-1 items-start gap-3 text-left">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      notif.isRead
                        ? 'border-line bg-deep text-muted'
                        : 'border-accent/40 bg-accent/10 text-accent shadow-[0_0_12px_rgba(56,189,248,0.3)]'
                    }`}
                  >
                    {notif.type?.includes('trip') ? <Truck className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className={`text-sm ${notif.isRead ? 'text-slate-300' : 'text-ink font-semibold'}`}>
                        {notif.title}
                      </h4>
                      {!notif.isRead && (
                        <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-muted leading-relaxed">{notif.message}</p>
                    <div className="flex items-center gap-2 text-[11px] text-faint pt-1">
                      <Clock className="h-3 w-3" />
                      <span>{formatDate(notif.createdAt, true)}</span>
                    </div>
                  </div>
                </button>

                {!notif.isRead && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleMarkRead(notif._id)}
                  >
                    Mark read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

