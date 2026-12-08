import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import GlassPanel from './GlassPanel';
import FloatingCard from './FloatingCard';
import { EASE_OUT } from '../../utils/motion';

/*
 * Chart panel with subtle depth (small tilt + lift on hover).
 * The chart mounts only after the panel has assembled (`revealAt`, seconds)
 * AND is on screen, so Recharts' progressive draw (lines left→right, bars
 * growing, donut sweeping) plays while the user is actually looking.
 * A one-time light sweep crosses the panel as the data draws in.
 */
export default function AnimatedChartPanel({ revealAt = 0, height = 260, children, loading = false, glow = '56,189,248', className = '', ...panelProps }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setReady(true), reduce ? 0 : revealAt * 1000);
    return () => clearTimeout(id);
  }, [revealAt, reduce]);

  const show = inView && ready && !loading;

  return (
    <FloatingCard maxTilt={2.5} lift={14} glow={glow} className={className}>
      <GlassPanel bare className="h-full" {...panelProps}>
        <div ref={ref} style={{ height, minHeight: 200 }} className="relative">
          {loading && <div className="skeleton h-full w-full" />}
          {show && (
            <>
              <motion.div className="h-full" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE_OUT }}>
                {children}
              </motion.div>
              {!reduce && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
                  <motion.div
                    className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-sky-400/10 to-transparent"
                    initial={{ x: '-120%' }}
                    animate={{ x: '360%' }}
                    transition={{ duration: 1.4, ease: EASE_OUT, delay: 0.1 }}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </GlassPanel>
    </FloatingCard>
  );
}
