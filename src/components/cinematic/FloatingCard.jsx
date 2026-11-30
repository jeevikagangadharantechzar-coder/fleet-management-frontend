import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { SPRING_TILT } from '../../utils/motion';

const canHover = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

/*
 * Layer 3 – a floating glass card with real 3D depth.
 *
 * Built from stacked layers inside one preserve-3d body:
 *   translateZ(-60)  floor shadow   – darkens and spreads as the card lifts
 *   translateZ(-16)  thickness slab – becomes visible as an edge when tilted
 *   translateZ(0)    glass face     – surface, pointer light, edge light, floor glow
 *   translateZ(lift) content        – pops toward the viewer on hover
 *
 * The pointer tilts the body up to `maxTilt` degrees on the Dashboard only;
 * on other pages the card remains steady and constant.
 */
export default function FloatingCard({ children, className = '', glow = '56,189,248', maxTilt = 9, lift = 34 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const location = useLocation();

  // Tilt/shake effect is enabled ONLY on Dashboard ('/' or '/dashboard')
  // Decided once on mount, so a card on a page that is animating out doesn't change behaviour.
  const [isDashboard] = useState(() => location?.pathname === '/' || location?.pathname === '/dashboard');
  const interactive = canHover && !reduce && isDashboard;

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const hover = useSpring(0, { stiffness: 200, damping: 22 });

  const rotateX = useSpring(useTransform(py, [0, 1], [maxTilt, -maxTilt]), SPRING_TILT);
  const rotateY = useSpring(useTransform(px, [0, 1], [-maxTilt, maxTilt]), SPRING_TILT);
  const bodyZ = useTransform(hover, [0, 1], [0, lift * 0.6]);
  const contentZ = useTransform(hover, [0, 1], [0, lift]);
  const shadowOpacity = useTransform(hover, [0, 1], [0.35, 0.85]);
  const shadowX = useTransform(rotateY, (v) => v * -2.2);
  const shadowY = useTransform(rotateX, (v) => v * 2.2 + 18);

  const lightX = useTransform(px, (v) => `${v * 100}%`);
  const lightY = useTransform(py, (v) => `${v * 100}%`);
  const reflection = useMotionTemplate`radial-gradient(460px circle at ${lightX} ${lightY}, rgba(${glow},0.16), transparent 45%)`;
  const sheen = useMotionTemplate`linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.06) ${lightX}, transparent 70%)`;

  const onMove = (e) => {
    if (!interactive) return;
    const rect = ref.current.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width);
    py.set((e.clientY - rect.top) / rect.height);
  };
  const onEnter = () => interactive && hover.set(1);
  const onLeave = () => {
    px.set(0.5);
    py.set(0.5);
    hover.set(0);
  };

  return (
    <div className={`group/card h-full ${className}`} style={{ perspective: 1100 }}>
      <motion.div
        ref={ref}
        onPointerEnter={onEnter}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={interactive ? { rotateX, rotateY, z: bodyZ } : undefined}
        className="relative h-full [transform-style:preserve-3d]"
      >
        {interactive && (
          <>
            {/* Floor shadow */}
            <motion.div
              aria-hidden="true"
              className="absolute inset-x-4 top-4 bottom-0 rounded-2xl bg-black blur-2xl"
              style={{ opacity: shadowOpacity, x: shadowX, y: shadowY, z: -60 }}
            />
            {/* Thickness slab */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-2xl border border-sky-400/15 bg-gradient-to-b from-[#0d1729] to-[#060a12]"
              style={{ transform: 'translateZ(-16px)' }}
            />
          </>
        )}

        {/* Glass face */}
        <div
          className="absolute inset-0 overflow-hidden rounded-2xl border border-line bg-gradient-to-b from-elevated to-surface shadow-[var(--shadow-panel)] transition-[border-color] duration-300 group-hover/card:border-line-strong"
        >
          {interactive && (
            <>
              <motion.div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100" style={{ background: reflection }} />
              <motion.div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100" style={{ background: sheen }} />
            </>
          )}
          <div
            className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-60 transition-opacity duration-300 group-hover/card:opacity-100"
            style={{ background: `linear-gradient(90deg, transparent, rgba(${glow},0.75), transparent)` }}
          />
          <div
            className="pointer-events-none absolute -bottom-12 left-1/2 h-24 w-3/4 -translate-x-1/2 rounded-full opacity-30 blur-2xl transition-opacity duration-500 group-hover/card:opacity-70"
            style={{ background: `rgba(${glow},0.4)` }}
          />
        </div>

        {/* Content – lifts toward the viewer */}
        <motion.div className="relative h-full [transform-style:preserve-3d]" style={interactive ? { z: contentZ } : undefined}>
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}
