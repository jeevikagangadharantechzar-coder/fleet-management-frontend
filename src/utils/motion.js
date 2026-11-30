// Shared motion system. Every animated component uses these variants so
// timing and easing stay consistent across the app.

export const EASE_OUT = [0.16, 1, 0.3, 1]; // expo-out: fast start, long settle
export const EASE_IN_OUT = [0.65, 0, 0.35, 1];

export const SPRING_SOFT = { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 };
export const SPRING_SNAPPY = { type: 'spring', stiffness: 420, damping: 32 };
export const SPRING_TILT = { stiffness: 220, damping: 22, mass: 0.6 };

/*
 * Cinematic entrance timeline (seconds from layout mount):
 *   0.00 background → 0.15 sidebar → 0.30 top bar → 0.45 heading
 *   0.60 KPI cards (staggered) → 1.00 charts → 1.30 tables/timeline
 * After the first visit a compressed timeline is used instead.
 */
export const INTRO = { background: 0, sidebar: 0.25, topbar: 0.45, camera: 0.35, heading: 0.55, cards: 0.7, charts: 1.0, lists: 1.3 };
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
   Break-apart / assemble system (used by <ShardPanel>)
   Every ShardPanel is a "fragment". The routed page passes hidden → show →
   exit down to all fragments through variant propagation, so one route
   change makes the whole page shatter and the next page assemble.
   ========================================================================== */

// Golden-angle spread gives every fragment a different, well-distributed direction.
export function fragmentDirection(index) {
  const a = ((index * 137.508 + 35) * Math.PI) / 180;
  return { x: Math.cos(a), y: Math.sin(a) };
}

// Camera: the whole page dollies in from below/behind; recedes slightly on exit.
export const cameraVariants = {
  hidden: { rotateX: 9, y: 50, scale: 0.95 },
  show: (delay = 0) => ({ rotateX: 0, y: 0, scale: 1, transition: { duration: 0.65, ease: EASE_OUT, delay } }),
  exit: { scale: 0.97, rotateX: -3, transition: { duration: 0.22, ease: EASE_IN_OUT } },
};

export const fragmentVariants = {
  hidden: ({ index = 0 }) => {
    const d = fragmentDirection(index);
    return { opacity: 0, x: d.x * 110, y: d.y * 80 + 40, z: -320, rotateX: -d.y * 24 + 10, rotateY: d.x * 30, scale: 0.84 };
  },
  show: ({ delay = 0 }) => ({
    opacity: 1,
    x: 0,
    y: 0,
    z: 0,
    rotateX: 0,
    rotateY: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 140, damping: 21, mass: 0.9, delay, opacity: { duration: 0.25, delay } },
  }),
  exit: ({ index = 0, getVector }) => {
    const d = getVector?.() || fragmentDirection(index);
    return {
      x: d.x * 160,
      y: d.y * 120,
      z: -380,
      rotateX: -d.y * 34,
      rotateY: d.x * 40,
      scale: 0.78,
      opacity: 0,
      transition: {
        duration: 0.42,
        ease: [0.5, 0, 0.75, 0],
        delay: Math.min(index * 0.012, 0.1),
        opacity: { duration: 0.22, delay: Math.min(index * 0.012, 0.1) + 0.2 },
      },
    };
  },
};

// The real panel content: invisible while the shards assemble, lands once they lock in.
export const surfaceVariants = {
  hidden: { opacity: 0, scale: 0.985 },
  show: ({ delay = 0 }) => ({ opacity: 1, scale: 1, transition: { duration: 0.4, ease: EASE_OUT, delay: delay + SHARD_LAND - 0.1 } }),
  exit: { opacity: 0, scale: 1.02, transition: { duration: 0.12, delay: 0.04 } },
};

/*
 * Broken-glass shards of a fragment (see ShardPanel).
 * Each shard knows its centre offset from the panel centre (dx, dy in -0.5..0.5)
 * and two random seeds, so it flies its own tumbling path.
 */
const SHARD_FLIGHT = 0.85; // seconds from scattered to locked in
export const SHARD_LAND = SHARD_FLIGHT + 0.12; // + the largest per-shard stagger

const scatter = ({ dx, dy, seed, seed2 }) => ({
  x: dx * 760 + (seed - 0.5) * 300,
  y: dy * 560 + (seed2 - 0.5) * 240 - 70,
  z: -700 - seed * 650,
  rotateX: (seed2 - 0.5) * 340,
  rotateY: (seed - 0.5) * 380,
  rotateZ: (seed - 0.5) * 200,
});

export const shardVariants = {
  hidden: (s) => ({ opacity: 0, scale: 0.7, ...scatter(s) }),
  show: (s) => {
    const h = scatter(s);
    const d = (s.delay || 0) + s.seed * 0.12;
    // Curved flight: fast approach, tumbling slows, a small push toward the
    // viewer (z overshoot) and then it settles into place.
    const path = { duration: SHARD_FLIGHT, times: [0, 0.68, 1], ease: ['circOut', 'easeInOut'], delay: d };
    return {
      x: [h.x, h.x * 0.12, 0],
      y: [h.y, h.y * 0.12 - 6, 0],
      z: [h.z, 70, 0],
      rotateX: [h.rotateX, h.rotateX * 0.1, 0],
      rotateY: [h.rotateY, h.rotateY * 0.1, 0],
      rotateZ: [h.rotateZ, h.rotateZ * 0.08, 0],
      scale: [0.7, 1.03, 1],
      opacity: [0, 1, 1, 0],
      transition: {
        default: path,
        z: { ...path, times: [0, 0.78, 1] },
        // Shards stay until the real card has faded in over them
        opacity: { duration: SHARD_FLIGHT + 0.5, times: [0, 0.12, 0.8, 1], delay: d },
      },
    };
  },
  exit: (s) => {
    const v = s.getVector?.() || { x: 0, y: 0 };
    const toward = s.seed > 0.55; // some shards burst toward the viewer, the rest fall away
    return {
      x: s.dx * 640 + v.x * 260 + (s.seed - 0.5) * 220,
      y: s.dy * 480 + v.y * 200 + (s.seed2 - 0.5) * 180 + 120, // a little gravity
      z: toward ? 220 + s.seed2 * 160 : -500 - s.seed2 * 500,
      rotateX: (s.seed2 - 0.5) * 320,
      rotateY: (s.seed - 0.5) * 340,
      rotateZ: (s.seed - 0.5) * 180,
      scale: toward ? 1.1 : 0.75,
      opacity: [1, 1, 0],
      transition: {
        default: { duration: 0.5, ease: [0.45, 0, 0.8, 0.25], delay: 0.06 + s.seed * 0.06 },
        opacity: { duration: 0.5, times: [0, 0.55, 1], delay: 0.06 + s.seed * 0.06 },
      },
    };
  },
};

// Crack lines: glow as the shards weld together; flash just before a break.
export const crackVariants = {
  hidden: { opacity: 0 },
  show: ({ delay = 0 }) => ({
    opacity: [0, 0, 1, 0],
    transition: { duration: SHARD_LAND + 0.55, times: [0, 0.6, 0.72, 1], delay },
  }),
  exit: { opacity: [0, 1, 0], transition: { duration: 0.3, times: [0, 0.25, 1] } },
};

// Reduced-motion fallback: a plain cross-fade.
export const fadeVariants = {
  hidden: { opacity: 0 },
  show: ({ delay = 0 }) => ({ opacity: 1, transition: { duration: 0.3, delay: Math.min(delay, 0.3) } }),
  exit: { opacity: 0, transition: { duration: 0.15 } },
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
