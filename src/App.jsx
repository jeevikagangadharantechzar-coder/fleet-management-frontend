import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import AppRoutes from './routes/AppRoutes';
import Spinner from './components/ui/Spinner';
import IntroStage, { shouldPlayIntro } from './components/cinematic/IntroStage';
import { fetchCurrentUser, refreshSession, sessionExpired } from './features/auth/authSlice';
import { setUnauthorizedHandler } from './services/api';
import { onDataChanged } from './services/socket';
import { getSculptureEngine } from './components/cinematic/sculptureEngine';

export default function App() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);
  // The cinematic intro plays once per session; the app UI mounts as it
  // zooms away, so the app's own entrance animations play in view.
  const [showIntro, setShowIntro] = useState(() => shouldPlayIntro()); // overlay mounted
  const [introDone, setIntroDone] = useState(() => !showIntro); // app may mount underneath

  useEffect(() => {
    // Any 401 from the API (expired/invalid token) logs the user out.
    setUnauthorizedHandler(() => dispatch(sessionExpired()));
    dispatch(fetchCurrentUser());
    // Start building the 3D scene early only when the intro will play. Logged-in
    // users (intro already seen) skip three.js entirely; the login page loads it itself.
    if (showIntro) getSculptureEngine();
  }, [dispatch]);

  // Permission grants made by an admin apply at once: the server announces role /
  // user changes over WebSocket and only then is the session re-read (no polling).
  useEffect(() => {
    if (status !== 'authenticated') return undefined;
    return onDataChanged(['roles', 'users'], () => dispatch(refreshSession()));
  }, [dispatch, status]);

  let content = null;
  if (introDone) {
    content =
      status === 'idle' || status === 'checking' ? (
        <div className="flex h-screen items-center justify-center">
          <Spinner size="lg" label="Loading FleetPro..." />
        </div>
      ) : (
        <AppRoutes />
      );
  }

  // The intro keeps the same tree position throughout, so it never remounts.
  return (
    <>
      {content}
      {showIntro && <IntroStage onEnd={() => setIntroDone(true)} onFinish={() => setShowIntro(false)} />}
    </>
  );
}
