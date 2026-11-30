import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Truck } from 'lucide-react';
import HeroSculpture, { INTRO_LENGTH } from './HeroSculpture';
import { EASE_OUT } from '../../utils/motion';
import { prefetchPages } from '../../routes/prefetch';

const KEY = 'fleetpro.introPlayed';

export function shouldPlayIntro() {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    return sessionStorage.getItem(KEY) !== '1';
  } catch {
    return false;
  }
}

/*
 * One-time cinematic intro (once per browser session): the bracket sculpture
 * flies in, locks closed, opens, closes – then the stage zooms away and the
 * app UI assembles underneath (onEnd), then the overlay unmounts (onFinish). Click or "Skip" ends it early.
 */
export default function IntroStage({ onEnd, onFinish }) {
  const [visible, setVisible] = useState(true);
  const endedRef = useRef(false);

  const end = () => {
    if (endedRef.current) return;
    endedRef.current = true;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* storage unavailable – the intro may play again next load */
    }
    setVisible(false);
    onEnd?.(); // the app mounts underneath while the stage zooms away
  };

  // Safety net: on very slow devices the show never holds the app back for long.
  useEffect(() => {
    prefetchPages(); // download the pages while the show plays, so the app appears instantly
    const id = setTimeout(end, (INTRO_LENGTH + 2.5) * 1000);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence onExitComplete={onFinish}>
      {visible && (
        <motion.div
          key="intro"
          className="fixed inset-0 z-[100] overflow-hidden bg-abyss"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.35, filter: 'blur(6px)' }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
          onClick={end}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#13224a_0%,#070b14_65%)]" />
          <HeroSculpture mode="intro" onDone={end} />

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.6, duration: 0.8, ease: EASE_OUT }}
            className="pointer-events-none absolute inset-x-0 bottom-[10vh] flex flex-col items-center gap-2 text-center"
          >
            <div className="flex items-center gap-2.5">
              <Truck className="h-5 w-5 text-sky-300" />
              <span className="font-display text-xl font-semibold text-ink">FleetPro</span>
            </div>
            <span className="text-[10px] tracking-[0.3em] text-muted uppercase">Fleet Management</span>
          </motion.div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              end();
            }}
            className="absolute top-5 right-5 rounded-lg border border-line bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            Skip intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
