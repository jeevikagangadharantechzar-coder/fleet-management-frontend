import { motion, useTransform } from 'motion/react';
import usePointerParallax from '../../hooks/usePointerParallax';
import { EASE_OUT } from '../../utils/motion';
import HeroSculpture from './HeroSculpture';



/*
 * Layer 1 – ambient background, built from depth layers that move at
 * different rates with the pointer (parallax):
 *
 *   far   – radial wash + drifting blue/violet light sources   (moves least)
 *   mid   – technical grid slowly panning
 *   floor – perspective grid plane scrolling toward the viewer
 *   hero  – 3D spinner of nested square rings in iridescent metal
 *           (HeroSculpture, spinner mode), appears after the intro and keeps
 *           rotating. Dimmed by `sculptureOpacity` so it never competes with content.
 *
 * On first load the whole scene "emerges": it starts pushed forward and dark,
 * then settles back into depth. Continuous motion is slow and low-contrast;
 * everything is static with prefers-reduced-motion and pauses in hidden tabs.
 */
export default function AmbientBackground({ sculptureOpacity = 0.4, spinner = true }) {
  const { x, y, enabled } = usePointerParallax();
  const layer = (depth) => ({
    x: useTransform(x, (v) => v * -depth), // eslint-disable-line react-hooks/rules-of-hooks
    y: useTransform(y, (v) => v * -depth), // eslint-disable-line react-hooks/rules-of-hooks
  });
  const far = layer(10);
  const mid = layer(22);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.22 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 2.2, ease: EASE_OUT }}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-abyss"
      aria-hidden="true"
    >
      {/* Far: wash + light sources */}
      <motion.div className="absolute -inset-16" style={enabled ? far : undefined}>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#0f1d36_0%,#070b14_62%)]" />
        {/* Light sources: soft radial gradients (no blur filter – cheap to move on the GPU) */}
        <div className="absolute -top-[30vh] left-0 h-[90vh] w-[90vh] animate-drift-a bg-[radial-gradient(circle,rgba(56,189,248,0.11)_0%,transparent_62%)] will-change-transform" />
        <div className="absolute top-[25vh] right-[-20vw] h-[100vh] w-[100vh] animate-drift-b bg-[radial-gradient(circle,rgba(99,102,241,0.12)_0%,transparent_62%)] will-change-transform" />
        {/* Horizon glow line */}
        <div className="absolute top-[58%] right-0 left-0 h-px bg-gradient-to-r from-transparent via-sky-400/25 to-transparent" />
        <div className="absolute top-[58%] right-[5%] left-[5%] h-48 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(14,165,233,0.06)_0%,transparent_70%)]" />
      </motion.div>

      {/* Mid: panning technical grid */}
      <motion.div className="absolute -inset-16" style={enabled ? mid : undefined}>
        {/* Mask stays still; only the grid inside it slides (transform = compositor-only) */}
        <div className="tech-grid-mask absolute inset-0 overflow-hidden">
          <div className="tech-grid-lines absolute -inset-[56px] animate-grid-pan will-change-transform" />
        </div>
      </motion.div>

      {/* Floor: perspective grid plane moving toward the camera */}
      <motion.div className="absolute -inset-x-16 bottom-0 h-[46vh]" style={enabled ? mid : undefined}>
        <div className="absolute inset-0 [perspective:520px] [perspective-origin:50%_0%]">
          <div className="floor-plane absolute -inset-x-[50%] bottom-0 h-[220%] origin-bottom overflow-hidden [transform:rotateX(72deg)]">
            <div className="floor-grid absolute inset-x-0 -top-[72px] bottom-0 animate-floor-scroll will-change-transform" />
          </div>
        </div>
      </motion.div>

      {/* Hero: 3D ring spinner (dimmed behind content). Off inside the app after login. */}
      {spinner && (
        <div className="absolute inset-0" style={{ opacity: sculptureOpacity }}>
          <HeroSculpture mode="spinner" />
        </div>
      )}

      {/* Vignette keeps the edges dark and the content readable */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(7,11,20,0.8)_100%)]" />
    </motion.div>
  );
}
