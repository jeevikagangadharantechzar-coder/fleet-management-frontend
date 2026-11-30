import api from './api';

export const notificationService = {
  // -> { notifications, unreadCount }
  getNotifications: (limit = 20) => api.get('/notifications', { params: { limit } }).then((res) => res.data),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`).then((res) => res.data.notification),
  markAllAsRead: () => api.post('/notifications/mark-all-read').then((res) => res.data),
};

export default notificationService;
