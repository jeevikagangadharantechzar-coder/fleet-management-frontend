import { AnimatePresence, motion } from 'motion/react';
import { NavLink, useLocation } from 'react-router-dom';
import { Truck, X } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { getNavForUser } from '../../utils/navigation';
import { SPRING_SNAPPY, sidebarEnter, sidebarItem, staggerContainer } from '../../utils/motion';
import { initials } from '../../utils/format';

function NavIcon({ icon: Icon, active }) {
  // Re-keyed on activation so the icon springs (scale + twist) every time it's selected.
  return (
    <motion.span
      key={active ? 'on' : 'off'}
      initial={active ? { scale: 0.5, rotate: -30 } : false}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 500, damping: 14 }}
      className="relative flex"
    >
      <Icon
        className={`h-[18px] w-[18px] shrink-0 transition-[color,transform,filter] duration-300 group-hover:translate-x-0.5 ${
          active ? 'text-accent drop-shadow-[0_0_8px_rgba(56,189,248,0.9)]' : ''
        }`}
      />
    </motion.span>
  );
}

function SidebarContent({ onNavigate, onClose, layoutGroup }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const sections = getNavForUser(user);

  return (
    <div className="relative flex h-full flex-col">
      {/* Brand */}
      <motion.div variants={sidebarItem} className="flex h-16 items-center justify-between px-5">
        <div className="flex items-center gap-3">
          <motion.div
            whileHover={{ rotateY: 180 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformPerspective: 400 }}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-accent/30 bg-gradient-to-br from-accent/25 to-accent-2/25 shadow-[0_0_30px_-6px_rgba(56,189,248,0.6)]"
          >
            <Truck className="h-5 w-5 text-sky-200" />
          </motion.div>
          <div>
            <p className="font-display text-base leading-tight font-semibold tracking-wide text-ink">FleetPro</p>
            <p className="text-[10px] tracking-[0.2em] text-muted uppercase">Fleet Management</p>
          </div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-ink" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        )}
      </motion.div>

      <div className="mx-5 h-px bg-gradient-to-r from-transparent via-line-strong to-transparent" />

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {sections.map((section) => (
          <div key={section.title}>
            <motion.p variants={sidebarItem} className="mb-2 px-3 text-[10px] font-semibold tracking-[0.18em] text-faint uppercase">
              {section.title}
            </motion.p>
            <ul className="space-y-1">
              {section.items.map(({ label, path, icon, exact }) => {
                // exact items (e.g. /trips) don't light up on their sub-pages (/trips/create)
                const active = exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
                return (
                  <motion.li key={path} variants={sidebarItem} style={{ transformPerspective: 600 }}>
                    <NavLink
                      to={path}
                      onClick={onNavigate}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        active ? 'text-ink' : 'text-muted hover:text-ink'
                      }`}
                    >
                      {/* Shared-layout highlight glides between items */}
                      {active && (
                        <motion.span
                          layoutId={`${layoutGroup}-active`}
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-xl border border-accent/25 bg-gradient-to-r from-accent/15 to-accent-2/10 shadow-[0_0_24px_-8px_rgba(56,189,248,0.6)]"
                        >
                          <span className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-accent shadow-[0_0_12px_rgba(56,189,248,0.9)]" />
                        </motion.span>
                      )}
                      {!active && <span className="absolute inset-0 rounded-xl bg-white/0 transition-colors group-hover:bg-white/[0.04]" />}
                      <NavIcon icon={icon} active={active} />
                      <span className="relative transition-transform duration-300 group-hover:translate-x-0.5">{label}</span>
                    </NavLink>
                  </motion.li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Signed-in user */}
      <motion.div variants={sidebarItem} className="m-3 flex items-center gap-3 rounded-xl border border-line bg-white/[0.02] p-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-xs font-semibold text-abyss">
          {initials(user?.name)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
          <p className="truncate text-xs text-muted">{user?.roleName}</p>
        </div>
      </motion.div>
    </div>
  );
}

// Layered sidebar body: dark glass + faint grid + light beam + glowing inner edge.
function SidebarLayers() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-sidebar/95 via-sidebar/90 to-abyss/95" />
      <div className="tech-grid absolute inset-0 opacity-40" />
      <div className="absolute -top-20 -left-16 h-72 w-72 rounded-full bg-accent/[0.07] blur-3xl" />
      <div className="absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-accent-2/[0.07] blur-3xl" />
      <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-sky-400/40 to-transparent" />
    </div>
  );
}

// No backdrop-filter: re-blurring the animated background every frame is costly.
// The layered body is opaque enough to read cleanly without it.
const SHELL = 'border-r border-line shadow-[12px_0_50px_-16px_rgba(0,0,0,0.9)]';

// Layer 2 – sidebar. Desktop: swings in once on a 3D hinge. Mobile: animated drawer.
export default function AnimatedSidebar({ open, onClose, delay }) {
  return (
    <>
      <motion.aside
        variants={sidebarEnter}
        custom={delay}
        initial="hidden"
        animate="show"
        style={{ transformPerspective: 1200, originX: 0 }}
        className={`fixed inset-y-0 left-0 z-30 hidden w-64 lg:block ${SHELL}`}
      >
        <SidebarLayers />
        <motion.div variants={staggerContainer} custom={{ delay: (delay ?? 0) + 0.25, stagger: 0.07 }} className="relative h-full">
          <SidebarContent layoutGroup="desktop" />
        </motion.div>
      </motion.aside>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-abyss/70 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.aside
              className={`absolute inset-y-0 left-0 w-72 max-w-[85vw] ${SHELL}`}
              initial={{ x: '-100%', rotateY: -25 }}
              animate={{ x: 0, rotateY: 0 }}
              exit={{ x: '-100%', rotateY: -25 }}
              style={{ transformPerspective: 1000, originX: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            >
              <SidebarLayers />
              <SidebarContent layoutGroup="mobile" onNavigate={onClose} onClose={onClose} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
