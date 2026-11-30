import { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useDispatch } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, CalendarDays, ChevronDown, KeyRound, LogOut, Menu } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import { logout } from '../../features/auth/authSlice';
import { initials } from '../../utils/format';
import { getRouteTitle } from '../../utils/navigation';
import { dropdownEnter, topbarEnter } from '../../utils/motion';
import NotificationPanel from './NotificationPanel';
import ChangePasswordModal from '../ChangePasswordModal';
import useNotifications from '../../hooks/useNotifications';

function useClickOutside(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onOutside]);
}

// Layer 2 – top navigation bar.
export default function CinematicTopbar({ onMenuClick, delay }) {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const menuRef = useRef(null);
  const notifRef = useRef(null);

  useClickOutside(menuRef, () => setMenuOpen(false));
  useClickOutside(notifRef, () => setNotifOpen(false));

  // Live over WebSocket (no polling); a toast announces anything new.
  const announce = useCallback((n) => toast(n.title, { icon: '🔔' }), []);
  const { items: notifications, unreadCount, markRead, markAllRead } = useNotifications({ limit: 20, onNew: announce });

  const handleMarkRead = (id) => markRead(id).catch(() => toast.error('Could not update the notification'));
  const handleMarkAllRead = () => markAllRead().catch(() => toast.error('Could not update notifications'));

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

  const handleLogout = async () => {
    await dispatch(logout());
    toast.success('Logged out');
    navigate('/login', { replace: true });
  };


  const iconBtn =
    'relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white/[0.02] text-muted transition-colors hover:border-line-strong hover:text-ink';

  return (
    <motion.header
      variants={topbarEnter}
      custom={delay}
      initial="hidden"
      animate="show"
      style={{ transformPerspective: 900, originY: 0 }}
      className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-gradient-to-b from-abyss/95 to-abyss/85 px-4 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)] sm:px-6"
    >
      <button type="button" onClick={onMenuClick} className={`${iconBtn} lg:hidden`} aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{getRouteTitle(pathname)}</p>
        <p className="hidden text-xs text-faint sm:block">FleetPro · Fleet Management System</p>
      </div>

      <div className="hidden items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-3 py-2 text-xs text-muted md:flex">
        <CalendarDays className="h-4 w-4 text-accent" />
        {today}
      </div>

      <div className="relative" ref={notifRef}>
        <button
          type="button"
          onClick={() => {
            setNotifOpen((v) => !v);
          }}
          className={iconBtn}
          aria-label="Notifications"
          aria-expanded={notifOpen}
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-abyss shadow-[0_0_10px_rgba(56,189,248,0.7)]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
        <NotificationPanel
          open={notifOpen}
          notifications={notifications}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
          onClose={() => setNotifOpen(false)}
        />
      </div>

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-3 rounded-xl border border-transparent py-1 pr-2 pl-1 transition-colors hover:border-line hover:bg-white/[0.03]"
          aria-expanded={menuOpen}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-xs font-semibold text-abyss shadow-[0_0_18px_-4px_rgba(56,189,248,0.7)]">
            {initials(user?.name)}
          </div>
          <div className="hidden text-left sm:block">
            <p className="text-sm leading-tight font-medium text-ink">{user?.name}</p>
            <p className="text-xs text-muted">{user?.roleName}</p>
          </div>
          <ChevronDown className={`hidden h-4 w-4 text-muted transition-transform sm:block ${menuOpen ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              variants={dropdownEnter}
              initial="hidden"
              animate="show"
              exit="exit"
              style={{ transformOrigin: 'top right' }}
              className="absolute right-0 mt-3 w-56 overflow-hidden rounded-2xl border border-line-strong bg-elevated/95 p-1.5 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.85)] backdrop-blur-xl"
            >
              <div className="border-b border-line px-3 py-2 sm:hidden">
                <p className="text-sm font-medium text-ink">{user?.name}</p>
                <p className="text-xs text-muted">{user?.roleName}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setPwdOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-white/[0.04] hover:text-ink"
              >
                <KeyRound className="h-4 w-4 text-accent" />
                Change password
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ChangePasswordModal open={pwdOpen} onClose={() => setPwdOpen(false)} />
    </motion.header>
  );
}
