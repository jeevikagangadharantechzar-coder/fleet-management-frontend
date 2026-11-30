import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Compass } from 'lucide-react';
import AmbientBackground from '../../components/cinematic/AmbientBackground';
import { EASE_OUT } from '../../utils/motion';

export default function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center p-6">
      <AmbientBackground />
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: EASE_OUT }}
        className="glass-panel edge-light flex max-w-md flex-col items-center gap-3 px-8 py-12 text-center"
      >
        <span className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent shadow-[0_0_32px_-8px_rgba(56,189,248,0.7)]">
          <Compass className="h-7 w-7" />
        </span>
        <p className="bg-gradient-to-b from-ink to-muted bg-clip-text font-display text-7xl font-bold text-transparent">404</p>
        <h1 className="font-display text-xl font-semibold text-ink">Off the route map</h1>
        <p className="text-sm text-muted">The page you are looking for does not exist or has been moved.</p>
        <Link
          to="/dashboard"
          className="mt-3 rounded-xl border border-sky-300/30 bg-gradient-to-b from-sky-400 to-sky-600 px-5 py-2.5 text-sm font-semibold text-abyss shadow-[0_6px_0_-2px_#075985,0_10px_24px_-8px_rgba(56,189,248,0.7)] transition-transform active:translate-y-0.5"
        >
          Back to Dashboard
        </Link>
      </motion.div>
    </div>
  );
}
