import axios from 'axios';
import { getToken } from '../utils/storage';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
});

let onUnauthorized = null;
// Registered once from App.jsx, avoiding a circular import between api and the store.
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLoginCall = error.config?.url?.includes('/auth/login');
    if (status === 401 && !isLoginCall && onUnauthorized) onUnauthorized();
    return Promise.reject(error);
  },
);

// Extracts a readable message from any API error.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    return error?.code === 'ECONNABORTED' ? 'Request timed out.' : 'Cannot reach the server. Is the backend running?';
  }
  return error.response.data?.message || fallback;
}

// Converts the API's 422 `errors` array into { fieldName: message } for forms.
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, e) => ({ ...acc, [e.field]: acc[e.field] || e.message }), {});
}

export default api;
