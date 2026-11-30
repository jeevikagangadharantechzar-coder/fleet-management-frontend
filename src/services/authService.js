import api from './api';

const authService = {
  login: (credentials) =>
    api.post('/auth/login', credentials).then((r) => {
      const data = r.data.data;
      if (data.user && data.permissions) {
        data.user.permissions = data.permissions;
      }
      return data;
    }),
  me: () =>
    api.get('/auth/me').then((r) => {
      const data = r.data.data;
      const user = data.user;
      if (user && data.permissions) {
        user.permissions = data.permissions;
      }
      return user;
    }),
  logout: () => api.post('/auth/logout').catch(() => null),
  changePassword: (payload) => api.put('/auth/change-password', payload).then((r) => r.data),
};

export default authService;
