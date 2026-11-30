import api from './api';

const dashboardService = {
  overview: () => api.get('/dashboard/overview').then((r) => r.data.data),
  admin: () => api.get('/dashboard/admin').then((r) => r.data.data),
  dispatch: () => api.get('/dashboard/dispatch').then((r) => r.data.data),
  driver: () => api.get('/dashboard/driver').then((r) => r.data.data),
  finance: () => api.get('/dashboard/finance').then((r) => r.data.data),
  maintenance: () => api.get('/dashboard/maintenance').then((r) => r.data.data),
};

export default dashboardService;
