import api from './api';

const settingsService = {
  get: () => api.get('/settings').then((r) => r.data.data),
  update: (payload) => api.put('/settings', payload).then((r) => r.data),
  // Today's rates from the internet (not saved): { base, rates: { AED: 25.37, … }, updatedAt, source }
  latestRates: () => api.get('/settings/exchange-rates/latest').then((r) => r.data.data),
};

export default settingsService;
