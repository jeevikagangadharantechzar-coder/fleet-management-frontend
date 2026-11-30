import { io } from 'socket.io-client';
import { getToken } from '../utils/storage';

/*
 * One shared real-time connection (Socket.IO over WebSocket) for the whole app.
 * Opened after login (CinematicLayout), closed on logout.
 * Components subscribe with onSocket(event, handler) – the returned function unsubscribes.
 *
 * URL:
 *  - VITE_API_URL is a full URL (frontend deployed separately) → that server's origin
 *  - development → the backend directly (vite.config.js `__DEV_BACKEND_URL__`), not
 *    through the Vite proxy; the backend's CORS already allows the dev origin
 *  - otherwise → same origin as the page (API served behind the same host)
 */
const apiUrl = import.meta.env.VITE_API_URL;
const devBackend = typeof __DEV_BACKEND_URL__ !== 'undefined' ? __DEV_BACKEND_URL__ : undefined; // eslint-disable-line no-undef
const SOCKET_URL =
  apiUrl && /^https?:\/\//.test(apiUrl) ? new URL(apiUrl).origin : import.meta.env.DEV ? devBackend : undefined;

let socket = null;
const listeners = new Map(); // event -> Set<handler>, re-attached if the socket is recreated
const reconnectHandlers = new Set();

let releaseTimer = null;

export function connectSocket() {
  clearTimeout(releaseTimer); // a quick remount keeps the existing connection
  const token = getToken();
  if (!token) return null;
  if (socket) {
    if (socket.auth?.token !== token) {
      socket.auth = { token };
      socket.disconnect().connect();
    }
    return socket;
  }
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
  });
  for (const [event, set] of listeners) set.forEach((h) => socket.on(event, h));
  // Only after a dropped connection comes back (not on the first connect).
  socket.io.on('reconnect', () => reconnectHandlers.forEach((h) => h()));
  return socket;
}

/** Close the connection now (logout). */
export function disconnectSocket() {
  clearTimeout(releaseTimer);
  if (!socket) return;
  socket.disconnect();
  socket = null;
}

/*
 * Close the connection unless something reconnects within a moment. Used by the
 * layout's effect cleanup: React (dev StrictMode) unmounts and remounts once on
 * start-up, and closing mid-handshake logs "WebSocket is closed before the
 * connection is established".
 */
export function releaseSocket(delayMs = 1000) {
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(disconnectSocket, delayMs);
}

/** Run `handler` when a lost connection is restored (to catch up on missed changes). */
export function onReconnect(handler) {
  reconnectHandlers.add(handler);
  return () => reconnectHandlers.delete(handler);
}

/*
 * Subscribe to "records of these kinds changed" (server event `data:changed`).
 * `entities` are API areas: 'trips', 'expenses', 'vehicles', 'drivers',
 * 'maintenance', 'users', 'roles', 'settings'. Omit to react to any change.
 * Bursts are merged so one action causes at most one reload.
 */
export function onDataChanged(entities, handler, delayMs = 300) {
  const wanted = entities?.length ? new Set(entities) : null;
  let timer = null;
  const off = onSocket('data:changed', ({ entity } = {}) => {
    if (wanted && !wanted.has(entity)) return;
    clearTimeout(timer);
    timer = setTimeout(handler, delayMs);
  });
  return () => {
    clearTimeout(timer);
    off();
  };
}

/** Subscribe to a server event (works before or after the socket connects). */
export function onSocket(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
  socket?.on(event, handler);
  return () => {
    listeners.get(event)?.delete(handler);
    socket?.off(event, handler);
  };
}
