import { motion } from 'motion/react';
import { headingEnter } from '../../utils/motion';

export default function PageHeader({ title, subtitle, actions, eyebrow, delay = 0 }) {
  return (
    <motion.div
      variants={headingEnter}
      custom={delay}
      initial="hidden"
      animate="show"
      className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        {eyebrow && <p className="mb-1.5 text-[11px] font-semibold tracking-[0.2em] text-accent uppercase">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </motion.div>
  );
}
