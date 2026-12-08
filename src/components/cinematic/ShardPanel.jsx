import { useMemo } from 'react';
import { motion } from 'motion/react';
import { fadeVariants } from '../../utils/motion';

/*
 * Page section that fades in on enter and out on exit. Sequenced by `delay`,
 * and registered with the page's AnimatePresence through the exit label.
 *
 * `index`, `cols`, `rows` and `tiles` are accepted for compatibility with
 * existing call sites (they drove the removed broken-glass effect).
 */
export default function ShardPanel({ children, index = 0, delay = 0, cols, rows, tiles, className = '' }) {
  const custom = useMemo(() => ({ index, delay }), [index, delay]);

  return (
    <motion.div variants={fadeVariants} custom={custom} initial="hidden" animate="show" exit="exit" className={className}>
      {children}
    </motion.div>
  );
}
