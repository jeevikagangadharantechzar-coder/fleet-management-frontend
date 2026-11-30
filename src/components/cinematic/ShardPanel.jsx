import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { crackVariants, fadeVariants, fragmentVariants, shardVariants, surfaceVariants } from '../../utils/motion';

// Deterministic 0..1 noise so tiles scatter the same way on every render.
function noise(a, b) {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/*
 * Break-apart / assemble fragment.
 *
 * Layers (inside one 3D fragment):
 *   surface – the real panel content
 *   shards  – the panel broken like glass: irregular triangles and quads cut
 *             along a jittered crack pattern (density ≈ cols×rows cells)
 *   cracks  – the crack lines, which glow as the pieces weld together
 *
 * Enter:  shards tumble in from scattered deep-3D positions along curved
 *         paths → overshoot toward the viewer → lock in → the cracks glow →
 *         the real panel fades in on top and the shards dissolve.
 * Exit:   the cracks flash → the panel bursts into the same shards, which
 *         tumble outward (some toward the viewer, some falling away) → fade.
 *
 * Fragments are sequenced by `delay` (enter) and `index` (exit stagger), so a
 * whole page shatters/assembles as one coordinated scene.
 */
export default function ShardPanel({ children, index = 0, delay = 0, cols = 3, rows = 2, tiles = true, className = '' }) {
  const reduce = useReducedMotion();
  const location = useLocation();
  const outerRef = useRef(null);

  // The shard scatter/break/shake animation is enabled ONLY on Dashboard ('/' or '/dashboard').
  // Decided once, on mount: while a page is leaving, the URL already shows the
  // NEXT route. Re-deciding then would swap this panel's whole subtree mid-exit,
  // remounting the old page (re-fetching its data) and stalling the transition.
  const [isDashboard] = useState(() => location?.pathname === '/' || location?.pathname === '/dashboard');
  const shouldAnimateTiles = tiles && isDashboard;

  // Direction from the viewport centre to this panel, read at exit time.
  // Cached briefly: the fragment and all its tiles ask for it in the same
  // frame, and measuring once avoids forcing layout over and over.
  const vectorCache = useRef({ at: 0, value: null });
  const getVector = useCallback(() => {
    const now = performance.now();
    if (now - vectorCache.current.at < 250) return vectorCache.current.value;
    const el = outerRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    let x = (r.left + r.width / 2 - window.innerWidth / 2) / (window.innerWidth / 2);
    let y = (r.top + r.height / 2 - window.innerHeight / 2) / (window.innerHeight / 2);
    const len = Math.hypot(x, y) || 1;
    const mag = Math.max(len, 0.45); // panels near the centre still move visibly
    x = (x / len) * mag;
    y = (y / len) * mag;
    vectorCache.current = { at: now, value: { x, y } };
    return { x, y };
  }, []);

  const custom = useMemo(() => ({ index, delay, getVector }), [index, delay, getVector]);

  // Explicit initial/animate/exit: the fragment always assembles, even if it
  // mounts late (lazy chunk, data loading). `exit` registers it with the
  // page's AnimatePresence, which waits for every fragment to finish breaking
  // apart before the next page enters.
  if (reduce || !isDashboard) {
    return (
      <motion.div variants={fadeVariants} custom={custom} {...LIFECYCLE} className={className}>
        {children}
      </motion.div>
    );
  }

  return (
    <div ref={outerRef} className={`relative ${className}`}>
      <motion.div
        variants={fragmentVariants}
        custom={custom}
        {...LIFECYCLE}
        style={FRAGMENT_STYLE}
        className="relative h-full [transform-style:preserve-3d]"
      >
        <motion.div variants={surfaceVariants} custom={custom} className="relative h-full">
          {children}
        </motion.div>

        {shouldAnimateTiles && <ShardTiles cols={cols} rows={rows} index={index} delay={delay} getVector={getVector} />}
      </motion.div>
    </div>
  );
}

/*
 * Cut the panel into irregular shards. A (cols+1)×(rows+1) grid of points is
 * jittered (edge points slide only along their edge, so the outline stays
 * intact); each cell becomes a quad or is split into two triangles.
 * Deterministic, so a panel always breaks the same way.
 */
function buildShards(cols, rows, index) {
  const pts = [];
  for (let r = 0; r <= rows; r += 1) {
    const row = [];
    for (let c = 0; c <= cols; c += 1) {
      let x = c / cols;
      let y = r / rows;
      if (c > 0 && c < cols) x += (noise(index + 3, r * 31 + c) - 0.5) * (0.62 / cols);
      if (r > 0 && r < rows) y += (noise(index + 7, r * 17 + c * 3) - 0.5) * (0.62 / rows);
      row.push([x * 100, y * 100]);
    }
    pts.push(row);
  }

  const polys = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = pts[r][c];
      const b = pts[r][c + 1];
      const d = pts[r + 1][c + 1];
      const e = pts[r + 1][c];
      const seed = noise(index + 1, r * cols + c + 1);
      if (seed < 0.38) polys.push([a, b, d, e]);
      else if (seed < 0.7) polys.push([a, b, d], [a, d, e]);
      else polys.push([a, b, e], [b, d, e]);
    }
  }

  return polys.map((poly, i) => {
    const xs = poly.map((p) => p[0]);
    const ys = poly.map((p) => p[1]);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const w = Math.max(...xs) - minX || 1;
    const h = Math.max(...ys) - minY || 1;
    const cx = xs.reduce((s, v) => s + v, 0) / poly.length;
    const cy = ys.reduce((s, v) => s + v, 0) / poly.length;
    return {
      key: i,
      box: { left: `${minX}%`, top: `${minY}%`, width: `${w}%`, height: `${h}%` },
      // polygon in the shard's own 0..100 box
      points: poly.map(([x, y]) => `${(((x - minX) / w) * 100).toFixed(2)},${(((y - minY) / h) * 100).toFixed(2)}`).join(' '),
      // crack outline in panel space
      outline: poly.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' '),
      dx: cx / 100 - 0.5,
      dy: cy / 100 - 0.5,
      seed: noise(index + 11, i + 1),
      seed2: noise(index + 19, i * 7 + 3),
    };
  });
}

/*
 * The glass shards + crack lines. Memoised with stable props, so when the page
 * re-renders (data arriving, filters changing) they are skipped entirely – they
 * only ever animate through the variant labels inherited from their fragment.
 */
const ShardTiles = memo(function ShardTiles({ cols, rows, index, delay, getVector }) {
  const shards = useMemo(
    () => buildShards(cols, rows, index).map((s) => ({ ...s, delay, getVector })),
    [cols, rows, index, delay, getVector],
  );
  const crackCustom = useMemo(() => ({ delay }), [delay]);
  const gradId = `shard-sheen-${index}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="rgba(125,211,252,0.32)" />
            <stop offset="0.45" stopColor="rgba(99,102,241,0.06)" />
            <stop offset="1" stopColor="rgba(56,189,248,0.14)" />
          </linearGradient>
        </defs>
      </svg>

      {shards.map((s) => (
        <motion.div key={s.key} variants={shardVariants} custom={s} style={{ ...s.box, ...SHARD_STYLE }} className="absolute">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible">
            <polygon points={s.points} fill="#13203a" fillOpacity="0.97" />
            <polygon
              points={s.points}
              fill={`url(#${gradId})`}
              stroke="rgba(125,211,252,0.7)"
              strokeWidth="1.2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </motion.div>
      ))}

      {/* Crack lines – glow while the pieces weld, flash before a break */}
      <motion.svg
        variants={crackVariants}
        custom={crackCustom}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
        style={{ filter: 'drop-shadow(0 0 4px rgba(56,189,248,0.9))' }}
      >
        {shards.map((s) => (
          <polygon
            key={s.key}
            points={s.outline}
            fill="none"
            stroke="rgba(186,230,253,0.95)"
            strokeWidth="1.4"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </motion.svg>
    </div>
  );
});

const SHARD_STYLE = { transformPerspective: 1000 };
const FRAGMENT_STYLE = { transformPerspective: 1400 };
const LIFECYCLE = { initial: 'hidden', animate: 'show', exit: 'exit' };
