import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'motion/react';
import { store } from './features/store';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        {/* reducedMotion="user": transform animations are skipped when the OS asks for reduced motion */}
        <MotionConfig reducedMotion="user">
          <App />
        </MotionConfig>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              fontSize: '14px',
              background: 'rgba(21,34,56,0.95)',
              color: '#f8fafc',
              border: '1px solid rgba(148,163,184,0.25)',
              borderRadius: '14px',
              boxShadow: '0 20px 40px -12px rgba(0,0,0,0.85)',
              backdropFilter: 'blur(12px)',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#0b1220' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#0b1220' } },
          }}
        />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
