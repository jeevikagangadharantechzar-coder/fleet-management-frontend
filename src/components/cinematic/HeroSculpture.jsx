import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { getSculptureEngine, INTRO_LENGTH } from './sculptureEngine';

export { INTRO_LENGTH };

/*
 * Host for the shared 3D sculpture engine (see sculptureEngine.js).
 *   mode="intro"   – one-time bracket show; calls onDone when finished
 *   mode="spinner" – background ring spinner that rotates continuously
 * The WebGL canvas is created once per session and moves between hosts, so
 * page changes are instant and the spinner never restarts.
 */
export default function HeroSculpture({ mode = 'spinner', onDone, className = '' }) {
  const hostRef = useRef(null);
  const reduce = useReducedMotion();
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const host = hostRef.current;
    let active = true;
    let engine = null;
    getSculptureEngine().then((e) => {
      if (!active) return;
      if (!e) {
        if (mode === 'intro') doneRef.current?.(); // no WebGL – skip the intro
        return;
      }
      engine = e;
      engine.attach(host, { mode, reduce, onDone: () => doneRef.current?.() });
    });
    return () => {
      active = false;
      engine?.detach(host);
    };
  }, [mode, reduce]);

  return <div ref={hostRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`} />;
}
