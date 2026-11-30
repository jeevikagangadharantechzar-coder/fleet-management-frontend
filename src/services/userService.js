import api from './api';

const userService = {
  list: (params) => api.get('/users', { params }).then((r) => r.data),
  roles: () => api.get('/users/roles').then((r) => r.data.data),
  get: (id) => api.get(`/users/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/users', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/users/${id}`, payload).then((r) => r.data),
  setStatus: (id, isActive) => api.patch(`/users/${id}/status`, { isActive }).then((r) => r.data),
  remove: (id) => api.delete(`/users/${id}`).then((r) => r.data),
  resetPassword: (id, password) => api.patch(`/users/${id}/reset-password`, { password }).then((r) => r.data),
};

export default userService;
