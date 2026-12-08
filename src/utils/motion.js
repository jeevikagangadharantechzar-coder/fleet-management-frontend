// Shared motion system. Every animated component uses these variants so
// timing and easing stay consistent across the app.

export const EASE_OUT = [0.16, 1, 0.3, 1]; // expo-out: fast start, long settle
export const EASE_IN_OUT = [0.65, 0, 0.35, 1];

export const SPRING_SOFT = { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 };
export const SPRING_SNAPPY = { type: 'spring', stiffness: 420, damping: 32 };
export const SPRING_TILT = { stiffness: 220, damping: 22, mass: 0.6 };

/*
 * Cinematic entrance timeline (seconds from layout mount):
 *   0.00 background → 0.05 sidebar → 0.10 top bar / heading
 *   0.15 KPI cards (staggered) → 0.25 charts → 0.35 tables/timeline
 * Kept short so data is on screen well within a second.
 * After the first visit a compressed timeline is used instead.
 */
export const INTRO = { background: 0, sidebar: 0.05, topbar: 0.1, camera: 0, heading: 0.1, cards: 0.15, charts: 0.25, lists: 0.35 };
export const REPEAT = { background: 0, sidebar: 0, topbar: 0, camera: 0, heading: 0, cards: 0.06, charts: 0.15, lists: 0.25 };

export const backgroundEnter = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 1.2, ease: EASE_OUT } },
};

// Sidebar swings in on a hinge along its left edge.
export const sidebarEnter = {
  hidden: { x: -90, rotateY: -32, opacity: 0 },
  show: (delay = INTRO.sidebar) => ({
    x: 0,
    rotateY: 0,
    opacity: 1,
    transition: { type: 'spring', stiffness: 80, damping: 17, delay, opacity: { duration: 0.4, delay } },
  }),
};

export const sidebarItem = {
  hidden: { opacity: 0, x: -22, rotateY: -40 },
  show: { opacity: 1, x: 0, rotateY: 0, transition: SPRING_SOFT },
};

// Top bar folds down from its top edge.
export const topbarEnter = {
  hidden: { y: -40, rotateX: 55, opacity: 0 },
  show: (delay = INTRO.topbar) => ({
    y: 0,
    rotateX: 0,
    opacity: 1,
    transition: { type: 'spring', stiffness: 90, damping: 18, delay, opacity: { duration: 0.4, delay } },
  }),
};

/* ==========================================================================
   Page sections (used by <ShardPanel>)
   The routed page passes hidden → show → exit down to every panel through
   variant propagation.
   ========================================================================== */

// Camera: the whole page dollies in from below/behind; recedes slightly on exit.
export const cameraVariants = {
  hidden: { rotateX: 9, y: 50, scale: 0.95 },
  show: (delay = 0) => ({ rotateX: 0, y: 0, scale: 1, transition: { duration: 0.35, ease: EASE_OUT, delay } }),
  exit: { scale: 0.97, rotateX: -3, transition: { duration: 0.12, ease: EASE_IN_OUT } },
};

// Time after a panel's delay until its content is visible (used to start count-ups/charts).
export const PANEL_LAND = 0.15;

// Panel enter/exit: a plain cross-fade.
export const fadeVariants = {
  hidden: { opacity: 0 },
  show: ({ delay = 0 }) => ({ opacity: 1, transition: { duration: 0.2, delay: Math.min(delay, 0.15) } }),
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

export const pageEnter = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: EASE_IN_OUT } },
};

export const headingEnter = {
  hidden: { opacity: 0, y: 16, filter: 'blur(6px)' },
  show: (delay = 0) => ({ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE_OUT, delay } }),
};

export const staggerContainer = {
  hidden: {},
  show: ({ delay = 0, stagger = 0.08 } = {}) => ({
    transition: { delayChildren: delay, staggerChildren: stagger },
  }),
};

// KPI cards "assemble": rise from depth with a slight backward tilt.
export const cardReveal = {
  hidden: { opacity: 0, y: 28, rotateX: -14, scale: 0.94, z: -60 },
  show: { opacity: 1, y: 0, rotateX: 0, scale: 1, z: 0, transition: SPRING_SOFT },
};

export const chartReveal = {
  hidden: { opacity: 0, scale: 0.96, y: 20 },
  show: (delay = 0) => ({ opacity: 1, scale: 1, y: 0, transition: { duration: 0.9, ease: EASE_OUT, delay } }),
};

export const tableRowEnter = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

export const modalBackdrop = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.25 } },
  exit: { opacity: 0, transition: { duration: 0.2, delay: 0.05 } },
};

export const modalEnter = {
  hidden: { opacity: 0, scale: 0.92, y: 24, rotateX: 10 },
  show: { opacity: 1, scale: 1, y: 0, rotateX: 0, transition: SPRING_SOFT },
  exit: { opacity: 0, scale: 0.96, y: 12, transition: { duration: 0.18, ease: EASE_IN_OUT } },
};

export const dropdownEnter = {
  hidden: { opacity: 0, y: -8, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: SPRING_SNAPPY },
  exit: { opacity: 0, y: -6, scale: 0.97, transition: { duration: 0.14 } },
};

export const notificationEnter = {
  hidden: { opacity: 0, x: 24 },
  show: { opacity: 1, x: 0, transition: SPRING_SNAPPY },
  exit: { opacity: 0, x: 24, transition: { duration: 0.15 } },
};

// The full cinematic intro plays once per page load; later visits to the
// dashboard (or tab switches) use the compressed timeline.
let introPlayed = false;
export function isIntroPending() {
  return !introPlayed;
}
export function markIntroPlayed() {
  introPlayed = true;
}
