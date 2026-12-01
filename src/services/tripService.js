import api from './api';
import { appendGeo } from '../utils/geo';

// Start / complete: odometer reading + odometer photo + phone GPS (multipart)
const odometerForm = (field, reading, photo, geo) => {
  const form = new FormData();
  form.append(field, reading);
  if (photo) form.append('photo', photo);
  appendGeo(form, geo);
  return form;
};

export const tripService = {
  // Main CRUD
  listTrips: (params) => api.get('/trips', { params }).then((res) => res.data),
  getTripById: (id) => api.get(`/trips/${id}`).then((res) => res.data.trip),
  createTrip: (data) => api.post('/trips', data).then((res) => res.data.trip),
  updateTrip: (id, data) => api.put(`/trips/${id}`, data).then((res) => res.data.trip),
  deleteTrip: (id) => api.delete(`/trips/${id}`).then((res) => res.data),

  // Assignment & Approval
  assignTrip: (id, data) => api.patch(`/trips/${id}/assign`, data).then((res) => res.data.trip),
  reassignTrip: (id, data) => api.patch(`/trips/${id}/reassign`, data).then((res) => res.data.trip),
  approveTrip: (id) => api.patch(`/trips/${id}/approve`).then((res) => res.data.trip),
  rejectTrip: (id, reason) => api.patch(`/trips/${id}/reject`, { reason }).then((res) => res.data.trip),
  cancelTrip: (id, reason) => api.patch(`/trips/${id}/cancel`, { reason }).then((res) => res.data.trip),

  // Driver actions
  getMyTrips: (params) => api.get('/trips/my-trips', { params }).then((res) => res.data.trips),
  acceptTrip: (id) => api.patch(`/trips/${id}/accept`).then((res) => res.data.trip),
  driverRejectTrip: (id, reason) => api.patch(`/trips/${id}/driver-reject`, { reason }).then((res) => res.data.trip),
  startTrip: (id, startingOdometer, photo, geo) => api.patch(`/trips/${id}/start`, odometerForm('startingOdometer', startingOdometer, photo, geo)).then((res) => res.data.trip),
  pauseTrip: (id) => api.patch(`/trips/${id}/pause`).then((res) => res.data.trip),
  resumeTrip: (id) => api.patch(`/trips/${id}/resume`).then((res) => res.data.trip),
  completeTrip: (id, endingOdometer, photo, geo) => api.patch(`/trips/${id}/complete`, odometerForm('endingOdometer', endingOdometer, photo, geo)).then((res) => res.data.trip),
  // Odometer photo (start | end) – private, shown via an object URL
  odometerPhotoBlob: (id, which) => api.get(`/trips/${id}/odometer-photo/${which}`, { responseType: 'blob' }).then((res) => res.data),

  // Availability
  getAvailableVehicles: (startTime, endTime, excludeTripId) =>
    api.get('/trips/available-vehicles', { params: { startTime, endTime, excludeTripId } }).then((res) => res.data.vehicles),
  getAvailableDrivers: (startTime, endTime, excludeTripId) =>
    api.get('/trips/available-drivers', { params: { startTime, endTime, excludeTripId } }).then((res) => res.data.drivers),
  checkAvailability: (params) => api.get('/trips/availability-check', { params }).then((res) => res.data),

  // Expenses & History
  // Expense with optional receipt file (multipart) – goes to the accountant queue
  addTripExpense: (id, data, files = [], geo = null) => {
    const form = new FormData();
    Object.entries(data).forEach(([k, v]) => v !== undefined && v !== '' && form.append(k, v));
    appendGeo(form, geo);
    [].concat(files || []).forEach((f) => form.append('receipts', f));
    return api.post(`/trips/${id}/expenses`, form).then((res) => res.data);
  },
  addTripEvent: (id, data) => api.patch(`/trips/${id}/events`, data).then((res) => res.data.trip),
  reviewTrip: (id, notes) => api.patch(`/trips/${id}/review`, { notes }).then((res) => res.data.trip),
  getTripHistory: (id) => api.get(`/trips/${id}/history`).then((res) => res.data.history),

  // Stats & Schedule
  getTripStats: () => api.get('/trips/dashboard/stats').then((res) => res.data.stats),
  getTripSchedule: (params) => api.get('/trips/dashboard/schedule', { params }).then((res) => res.data.trips),
};

export default tripService;
