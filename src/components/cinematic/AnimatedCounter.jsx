import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

// Counts from the previous value to `value` with an ease-out curve.
// Writes straight to the DOM node, so it doesn't re-render React on every frame.
export default function AnimatedCounter({ value = 0, duration = 1.6, delay = 0, format, className = '' }) {
  const ref = useRef(null);
  const from = useRef(0);
  const reduce = useReducedMotion();
  const fmt = format || ((n) => Math.round(n).toLocaleString('en-IN'));

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (reduce) {
      node.textContent = fmt(value);
      from.current = value;
      return undefined;
    }
    const controls = animate(from.current, value, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        node.textContent = fmt(v);
      },
    });
    from.current = value;
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce]);

  return (
    <span ref={ref} className={`tabular ${className}`}>
      {fmt(from.current)}
    </span>
  );
}
