import api from './api';

// Thin API clients for every module (each resolves to the API's { data, meta } or record).
const unwrap = (r) => r.data;

// Upload / view / delete files of a record (files are private: fetched with the auth header as blobs)
const filesOf = (base) => ({
  uploadAttachments: (id, files) => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    return api.post(`${base}/${id}/attachments`, form).then(unwrap);
  },
  attachmentBlob: (id, attId) => api.get(`${base}/${id}/attachments/${attId}`, { responseType: 'blob' }).then((r) => r.data),
  removeAttachment: (id, attId) => api.delete(`${base}/${id}/attachments/${attId}`).then(unwrap),
});

export const vehicleService = {
  list: (params) => api.get('/vehicles', { params }).then(unwrap),
  get: (id) => api.get(`/vehicles/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/vehicles', payload).then(unwrap),
  update: (id, payload) => api.put(`/vehicles/${id}`, payload).then(unwrap),
  setActive: (id, isActive) => api.patch(`/vehicles/${id}/status`, { isActive }).then(unwrap),
  remove: (id) => api.delete(`/vehicles/${id}`).then(unwrap),
  ...filesOf('/vehicles'),
};

export const driverService = {
  list: (params) => api.get('/drivers', { params }).then(unwrap),
  get: (id) => api.get(`/drivers/${id}`).then((r) => r.data.data),
  linkableUsers: () => api.get('/drivers/linkable-users').then((r) => r.data.data),
  create: (payload) => api.post('/drivers', payload).then(unwrap),
  update: (id, payload) => api.put(`/drivers/${id}`, payload).then(unwrap),
  setActive: (id, isActive) => api.patch(`/drivers/${id}/status`, { isActive }).then(unwrap),
  remove: (id) => api.delete(`/drivers/${id}`).then(unwrap),
  ...filesOf('/drivers'),
};

export const expenseService = {
  list: (params) => api.get('/expenses', { params }).then(unwrap),
  get: (id) => api.get(`/expenses/${id}`).then((r) => r.data.data),
  // Receipt is private: fetched with the auth header and shown via an object URL
  receiptBlob: (id) => api.get(`/expenses/${id}/receipt`, { responseType: 'blob' }).then((r) => r.data),
  attachmentBlob: (id, attId) => api.get(`/expenses/${id}/attachments/${attId}`, { responseType: 'blob' }).then((r) => r.data),
  removeAttachment: (id, attId) => api.delete(`/expenses/${id}/attachments/${attId}`).then(unwrap),
  // New receipt files are added to the existing ones
  resubmit: (id, fields, files = []) => {
    const form = new FormData();
    Object.entries(fields).forEach(([k, v]) => v !== undefined && v !== '' && form.append(k, v));
    [].concat(files || []).forEach((f) => form.append('receipts', f));
    return api.put(`/expenses/${id}`, form).then(unwrap);
  },
  review: (id, decision, comment) => api.patch(`/expenses/${id}/review`, { decision, comment }).then(unwrap),
  pay: (id, method, reference) => api.patch(`/expenses/${id}/pay`, { method, reference }).then(unwrap),
  reconcile: (id, reconciled) => api.patch(`/expenses/${id}/reconcile`, { reconciled }).then(unwrap),
};

export const maintenanceService = {
  list: (params) => api.get('/maintenance', { params }).then(unwrap),
  get: (id) => api.get(`/maintenance/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/maintenance', payload).then(unwrap),
  inspect: (id, payload) => api.patch(`/maintenance/${id}/inspect`, payload).then(unwrap),
  estimate: (id, payload) => api.patch(`/maintenance/${id}/estimate`, payload).then(unwrap),
  start: (id) => api.patch(`/maintenance/${id}/start`).then(unwrap),
  progress: (id, note) => api.patch(`/maintenance/${id}/progress`, { note }).then(unwrap),
  complete: (id, payload) => api.patch(`/maintenance/${id}/complete`, payload).then(unwrap),
  cancel: (id, reason) => api.patch(`/maintenance/${id}/cancel`, { reason }).then(unwrap),
};

export const reportService = {
  list: () => api.get('/reports').then((r) => r.data.data),
  run: (key, params) => api.get(`/reports/${key}`, { params }).then((r) => r.data.data),
  exportCsv: (key, params) => api.get(`/reports/${key}/export`, { params, responseType: 'blob' }).then((r) => r.data),
};

export const auditService = {
  list: (params) => api.get('/audit-logs', { params }).then(unwrap),
  facets: () => api.get('/audit-logs/facets').then((r) => r.data.data),
};
