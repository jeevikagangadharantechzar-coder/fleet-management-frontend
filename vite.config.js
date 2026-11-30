import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  // Backend address in development (one place). Override with VITE_BACKEND_URL in frontend/.env.
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const backend = env.VITE_BACKEND_URL || 'http://localhost:5000';

  return {
    plugins: [react(), tailwindcss()],
    define: {
      // The real-time socket connects straight to the backend in development
      // (not through the Vite proxy, whose WebSocket forwarding logs
      // "ws proxy error: ECONNABORTED" whenever a socket closes abruptly).
      __DEV_BACKEND_URL__: JSON.stringify(backend),
    },
    // Pre-bundle every dependency at startup, so Vite never finds one late
    // (e.g. recharts/three on a lazy page) and force-reloads the page mid-load.
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react-redux',
        '@reduxjs/toolkit',
        'react-router-dom',
        'react-hook-form',
        'react-hot-toast',
        'motion/react',
        'lucide-react',
        'axios',
        'recharts',
        'socket.io-client',
        'three',
        'three/addons/environments/RoomEnvironment.js',
      ],
    },
    server: {
      port: 5173,
      // Transform the entry and app shell as soon as the server starts.
      warmup: {
        clientFiles: ['./src/main.jsx', './src/App.jsx', './src/layouts/*.jsx', './src/routes/*.jsx'],
      },
      // Forward API and upload requests to the Express server during development.
      proxy: {
        '/api': backend,
        '/uploads': backend,
      },
    },
  };
});
