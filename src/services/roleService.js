import api from './api';

const roleService = {
  list: () => api.get('/roles').then((r) => r.data.data),
  permissions: () => api.get('/roles/permissions').then((r) => r.data.data), // catalog grouped by module
  create: (payload) => api.post('/roles', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/roles/${id}`, payload).then((r) => r.data),
  setStatus: (id, isActive) => api.patch(`/roles/${id}/status`, { isActive }).then((r) => r.data),
  remove: (id) => api.delete(`/roles/${id}`).then((r) => r.data),
};

export default roleService;
