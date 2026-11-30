import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { MoreHorizontal } from 'lucide-react';

/*
 * "More actions" (⋯) menu for table rows (reusable).
 *   <ActionMenu items={[{ label: 'Cancel trip', icon: XCircle, onClick, tone: 'danger' }, …]} />
 * Items that are falsy are skipped, so callers can write `cond && { … }`.
 * `{ divider: true }` draws a separator. The menu renders in a portal so a
 * scrolling table (overflow-x-auto) never clips it; it flips above the button
 * near the bottom of the screen and closes on outside click, Escape or scroll.
 */
const MENU_WIDTH = 200;

export default function ActionMenu({ items, label = 'More actions' }) {
  const list = items.filter(Boolean);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const byKeyboard = useRef(false); // focus the first item only when opened from the keyboard

  const close = (refocus = false) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  // Place the menu under the button (right-aligned), or above it if there is no room below.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const r = buttonRef.current.getBoundingClientRect();
    const height = menuRef.current?.offsetHeight || list.length * 38 + 12;
    const below = r.bottom + 6 + height <= window.innerHeight - 8;
    setPos({
      top: below ? r.bottom + 6 : Math.max(8, r.top - 6 - height),
      left: Math.min(Math.max(8, r.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8),
      origin: below ? 'top right' : 'bottom right',
    });
  }, [open, list.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) close();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close(true);
      }
    };
    const onScroll = (e) => {
      if (!menuRef.current?.contains(e.target)) close();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    // Keyboard users land on the first item; a mouse click leaves nothing pre-highlighted.
    if (byKeyboard.current) requestAnimationFrame(() => menuRef.current?.querySelector('[role="menuitem"]')?.focus());
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  const onMenuKey = (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const els = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
    const i = els.indexOf(document.activeElement);
    const next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: els.length - 1 }[e.key];
    els[(next + els.length) % els.length]?.focus();
  };

  if (!list.length) return null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          byKeyboard.current = e.detail === 0; // Enter/Space fire a click with detail 0
          setOpen((o) => !o);
        }}
        className={`rounded-xl p-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none ${
          open ? 'bg-white/[0.08] text-ink' : 'text-muted hover:bg-white/[0.06] hover:text-ink'
        }`}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={menuRef}
              role="menu"
              aria-label={label}
              onKeyDown={onMenuKey}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.12 }}
              style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: MENU_WIDTH, transformOrigin: pos?.origin }}
              className="z-[60] rounded-xl border border-line-strong bg-elevated p-1.5 shadow-[0_20px_40px_-12px_rgba(0,0,0,0.8)]"
            >
              {list.map((item, i) =>
                item.divider ? (
                  <div key={`d${i}`} role="separator" className="my-1 h-px bg-line" />
                ) : (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      close();
                      item.onClick();
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 ${
                      item.tone === 'danger'
                        ? 'text-red-300 hover:bg-red-400/10 focus-visible:bg-red-400/10'
                        : 'text-ink hover:bg-white/[0.06] focus-visible:bg-white/[0.06]'
                    }`}
                  >
                    {item.icon && <item.icon className="h-4 w-4 shrink-0 opacity-80" />}
                    {item.label}
                  </button>
                ),
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
