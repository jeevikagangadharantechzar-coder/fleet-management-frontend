import { AnimatePresence, motion } from 'motion/react';
import { BellOff, CheckCheck, ExternalLink } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { dropdownEnter, notificationEnter, staggerContainer } from '../../utils/motion';
import { formatDate } from '../../utils/format';

export default function NotificationPanel({ open, notifications = [], onMarkRead, onMarkAllRead, onClose }) {
  const navigate = useNavigate();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={dropdownEnter}
          initial="hidden"
          animate="show"
          exit="exit"
          style={{ transformOrigin: 'top right' }}
          className="absolute right-0 mt-3 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line-strong bg-elevated/95 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.85)] backdrop-blur-xl z-50"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-ink">Notifications</p>
              {unreadCount > 0 && (
                <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-semibold text-accent">
                  {unreadCount} new
                </span>
              )}
            </div>
            {notifications.length > 0 && onMarkAllRead && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="flex items-center gap-1 text-[11px] text-muted hover:text-ink transition-colors"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-deep text-muted">
                <BellOff className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium text-ink">You're all caught up</p>
              <p className="text-xs text-muted">Trip assignments, approvals and status updates will appear here.</p>
            </div>
          ) : (
            <>
              <motion.ul
                variants={staggerContainer}
                custom={{ stagger: 0.05 }}
                initial="hidden"
                animate="show"
                className="max-h-80 divide-y divide-line overflow-y-auto"
              >
                {notifications.slice(0, 10).map((n) => (
                  <motion.li
                    key={n._id}
                    variants={notificationEnter}
                    onClick={() => {
                      if (!n.isRead && onMarkRead) onMarkRead(n._id);
                      if (n.link) {
                        onClose?.();
                        navigate(n.link);
                      }
                    }}
                    className={`px-4 py-3 cursor-pointer transition-colors hover:bg-white/[0.04] ${
                      !n.isRead ? 'bg-accent/[0.04] border-l-2 border-accent' : ''
                    }`}
                  >
                    <p className={`text-sm ${!n.isRead ? 'font-semibold text-ink' : 'text-ink/80'}`}>{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{n.message}</p>
                    <p className="mt-1 text-[11px] text-faint">{formatDate(n.createdAt, true)}</p>
                  </motion.li>
                ))}
              </motion.ul>

              <div className="border-t border-line bg-[#0c1422] p-2 text-center">
                <Link
                  to="/notifications"
                  onClick={onClose}
                  className="flex items-center justify-center gap-1 text-xs font-medium text-accent hover:text-accent/80 transition-colors py-1"
                >
                  <span>View all notifications</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
