// Must match backend/utils/constants.js
export const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  COMPANY_ADMIN: 'company_admin',
  FLEET_MANAGER: 'fleet_manager',
  DISPATCHER: 'dispatcher',
  DRIVER: 'driver',
  ACCOUNTANT: 'accountant',
  MAINTENANCE_STAFF: 'maintenance_staff',
});


// Chart series colours – validated for colour-blind separation and 3:1
// contrast on the card surface (#101B2D). Assign in this order, never cycle.
export const SERIES = ['#3987e5', '#d95926', '#199e70', '#c98500'];
export const SERIES_NEUTRAL = '#64748b';

// Must match backend/utils/constants.js status keys.
export const VEHICLE_STATUS_META = {
  available: { label: 'Available', color: SERIES[0] },
  assigned: { label: 'Assigned', color: SERIES[1] },
  on_trip: { label: 'On Trip', color: SERIES[2] },
  under_maintenance: { label: 'Under Maintenance', color: SERIES[3] },
  inactive: { label: 'Inactive', color: SERIES_NEUTRAL },
};

export const TRIP_STATUS_META = {
  requested: { label: 'Requested', badge: 'gray' },
  pending_approval: { label: 'Pending Approval', badge: 'yellow' },
  assigned: { label: 'Assigned', badge: 'blue' },
  accepted: { label: 'Accepted', badge: 'indigo' },
  in_progress: { label: 'In Progress', badge: 'teal' },
  paused: { label: 'Paused', badge: 'yellow' },
  completed: { label: 'Completed', badge: 'green' },
  cancelled: { label: 'Cancelled', badge: 'gray' },
  rejected: { label: 'Rejected', badge: 'red' },
};

// Status meta for any stored trip status ('In Progress', 'in_progress', ...).
export function tripStatusMeta(status = '') {
  const key = String(status).toLowerCase().replace(/\s+/g, '_');
  return TRIP_STATUS_META[key] || { label: status || 'Unknown', badge: 'gray' };
}

// UI labels/colours for status values the API returns (the values themselves come from the backend).
export const LIVE_STATUS_META = {
  available: { label: 'Available', badge: 'green' },
  assigned: { label: 'Booked', badge: 'indigo' },
  on_trip: { label: 'On trip', badge: 'teal' },
  under_maintenance: { label: 'In workshop', badge: 'yellow' },
  on_leave: { label: 'On leave', badge: 'gray' },
  inactive: { label: 'Inactive', badge: 'red' },
};
export const EXPENSE_STATUS_META = {
  Pending: { label: 'Pending review', badge: 'yellow' },
  Returned: { label: 'Returned', badge: 'purple' },
  Approved: { label: 'Approved', badge: 'blue' },
  Rejected: { label: 'Rejected', badge: 'red' },
  Paid: { label: 'Paid', badge: 'green' },
};
export const WORK_ORDER_STATUS_META = {
  Requested: { label: 'Requested', badge: 'yellow' },
  Inspecting: { label: 'Inspecting', badge: 'indigo' },
  'In Progress': { label: 'In progress', badge: 'teal' },
  Completed: { label: 'Completed', badge: 'green' },
  Cancelled: { label: 'Cancelled', badge: 'gray' },
};
export const PRIORITY_META = {
  Low: { badge: 'gray' },
  Medium: { badge: 'blue' },
  High: { badge: 'yellow' },
  Critical: { badge: 'red' },
};

export const PASSWORD_RULES = {
  required: 'Password is required',
  minLength: { value: 8, message: 'At least 8 characters' },
  maxLength: { value: 64, message: 'At most 64 characters' },
  validate: {
    upper: (v) => /[A-Z]/.test(v) || 'Must contain an uppercase letter',
    lower: (v) => /[a-z]/.test(v) || 'Must contain a lowercase letter',
    number: (v) => /[0-9]/.test(v) || 'Must contain a number',
  },
};
