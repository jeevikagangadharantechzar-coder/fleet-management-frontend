import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cameraVariants } from '../../utils/motion';

/*
 * Routed page = one cinematic "scene".
 * - The page itself acts as the camera: it dollies in (tilted, lower, smaller
 *   → level) and recedes slightly when leaving.
 * - Its hidden/show/exit labels propagate to every <ShardPanel> inside, so all
 *   fragments assemble on enter and break apart on exit together.
 * Must be a direct child of <AnimatePresence mode="wait"> with a route key.
 */
export default function MotionPage({ children, delay = 0, className = '' }) {
  const reduce = useReducedMotion();
  // Once the camera has landed, drop the 3D perspective: a page that is still a
  // 3D layer makes the browser repaint far more on every scroll.
  const [settled, setSettled] = useState(false);
  return (
    <motion.div
      variants={reduce ? undefined : cameraVariants}
      custom={delay}
      initial="hidden"
      animate="show"
      exit="exit"
      onAnimationComplete={(name) => name === 'show' && setSettled(true)}
      style={settled ? SETTLED_STYLE : MOVING_STYLE}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const MOVING_STYLE = { transformPerspective: 1800, originY: 0 };
const SETTLED_STYLE = { originY: 0 };
