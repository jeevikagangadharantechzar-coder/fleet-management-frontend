import { motionValue, useReducedMotion, useSpring } from 'motion/react';

// One shared window listener feeds normalised pointer coordinates (-1..1)
// to every parallax consumer (background layers, card icons).
const pointerX = motionValue(0);
const pointerY = motionValue(0);
let installed = false;

function install() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return; // no parallax for touch
      pointerX.set((e.clientX / window.innerWidth) * 2 - 1);
      pointerY.set((e.clientY / window.innerHeight) * 2 - 1);
    },
    { passive: true },
  );
}

export default function usePointerParallax(spring = { stiffness: 45, damping: 18, mass: 0.8 }) {
  const reduce = useReducedMotion();
  if (!reduce) install();
  const x = useSpring(pointerX, spring);
  const y = useSpring(pointerY, spring);
  return { x, y, enabled: !reduce };
}
