import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShieldAlert } from 'lucide-react';
import { EASE_OUT } from '../../utils/motion';

export default function UnauthorizedPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, ease: EASE_OUT }}
      className="glass-panel edge-light mx-auto mt-10 flex max-w-lg flex-col items-center gap-3 px-8 py-14 text-center"
    >
      <span className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-400/25 bg-red-400/10 text-red-300 shadow-[0_0_32px_-8px_rgba(239,68,68,0.7)]">
        <ShieldAlert className="h-7 w-7" />
      </span>
      <h1 className="font-display text-2xl font-semibold text-ink">Access denied</h1>
      <p className="max-w-sm text-sm leading-relaxed text-muted">
        Your role does not have permission to open this page. Contact your administrator if you need access.
      </p>
      <Link
        to="/dashboard"
        className="mt-3 rounded-xl border border-line-strong bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/[0.08]"
      >
        Back to Dashboard
      </Link>
    </motion.div>
  );
}
