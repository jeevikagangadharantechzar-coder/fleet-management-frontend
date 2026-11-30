import { Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import Spinner from '../components/ui/Spinner';
import AmbientBackground from '../components/cinematic/AmbientBackground';
import AnimatedSidebar from '../components/cinematic/AnimatedSidebar';
import CinematicTopbar from '../components/cinematic/CinematicTopbar';
import MotionPage from '../components/cinematic/MotionPage';
import useIntro from '../hooks/useIntro';

import { prefetchPages } from '../routes/prefetch';
import { connectSocket, releaseSocket } from '../services/socket';

/*
 * Application shell, built as layers:
 *   1 ambient background → 2 sidebar + top bar → 3 page fragments
 *
 * The shell stays mounted while routes change, so its entrance plays once.
 * Route changes run through <AnimatePresence mode="wait">: the outgoing page's
 * fragments break apart first, then the incoming page assembles.
 */
export default function CinematicLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const timeline = useIntro();
  const routeChanges = useRef(0);
  const firstPath = useRef(pathname);

  useEffect(() => {
    if (pathname !== firstPath.current) routeChanges.current += 1;
  }, [pathname]);

  // Fetch the other pages only after the current page has painted and the browser is idle.
  useEffect(() => {
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => prefetchPages(), { timeout: 4000 });
    return () => cancel(id);
  }, []);

  // Live notifications: one WebSocket for the signed-in session, closed on logout.
  useEffect(() => {
    connectSocket();
    return () => releaseSocket(); // logout closes it at once (authSlice)
  }, []);

  const cameraDelay = routeChanges.current === 0 && pathname === firstPath.current ? timeline.camera : 0;

  return (
    <div className="relative min-h-screen">
      {/* No 3D spinner after login – keeps the app light and fast */}
      <AmbientBackground spinner={false} />
      <AnimatedSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} delay={timeline.sidebar} />
      <div className="lg:pl-64">
        <CinematicTopbar onMenuClick={() => setSidebarOpen(true)} delay={timeline.topbar} />
        {/* overflow-clip: fragments flying outward never cause scrollbars */}
        <main className="mx-auto max-w-[1600px] overflow-clip px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait" initial onExitComplete={() => window.scrollTo({ top: 0, behavior: 'instant' })}>
            <MotionPage key={pathname} delay={cameraDelay}>
              <Suspense fallback={<Spinner className="py-24" label="Loading…" />}>{outlet}</Suspense>
            </MotionPage>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
