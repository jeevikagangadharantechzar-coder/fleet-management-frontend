import { createElement, lazy } from 'react';

/*
 * React.lazy() always suspends on first render, and React 19 keeps a Suspense
 * fallback on screen for at least ~300 ms, even when the chunk is already
 * downloaded. That pause would interrupt the page-assemble animation.
 *
 * lazyWithPreload() returns a component that renders synchronously once its
 * module has been preloaded, and falls back to React.lazy only if it hasn't.
 */
function lazyWithPreload(loader) {
  let Loaded = null;
  let promise = null;
  const load = () => {
    if (!promise) {
      promise = loader().then((mod) => {
        Loaded = mod.default;
        return mod;
      });
    }
    return promise;
  };
  const LazyComponent = lazy(load);
  function PreloadableComponent(props) {
    return createElement(Loaded || LazyComponent, props);
  }
  PreloadableComponent.preload = load;
  return PreloadableComponent;
}

// The dashboard hub shows each dashboard the user's role has been granted.
export const DashboardPage = lazyWithPreload(() => import('../pages/dashboard/DashboardHub'));
export const RolesPage = lazyWithPreload(() => import('../pages/roles/RolesPage'));
export const VehiclesPage = lazyWithPreload(() => import('../pages/fleet/VehiclesPage'));
export const DriversPage = lazyWithPreload(() => import('../pages/fleet/DriversPage'));
export const ExpensesPage = lazyWithPreload(() => import('../pages/expenses/ExpensesPage'));
export const MaintenancePage = lazyWithPreload(() => import('../pages/maintenance/MaintenancePage'));
export const ReportsPage = lazyWithPreload(() => import('../pages/reports/ReportsPage'));
export const SettingsPage = lazyWithPreload(() => import('../pages/admin/SettingsPage'));
export const AuditLogPage = lazyWithPreload(() => import('../pages/admin/AuditLogPage'));
export const UsersPage = lazyWithPreload(() => import('../pages/users/UsersPage'));
export const TripsPage = lazyWithPreload(() => import('../pages/trips/TripsPage'));
export const CreateTripPage = lazyWithPreload(() => import('../pages/trips/CreateTripPage'));
export const PendingApprovalsPage = lazyWithPreload(() => import('../pages/trips/PendingApprovalsPage'));
export const DriverCockpitPage = lazyWithPreload(() => import('../pages/trips/DriverCockpitPage'));
export const TripSchedulePage = lazyWithPreload(() => import('../pages/trips/TripSchedulePage'));
export const TripDetailPage = lazyWithPreload(() => import('../pages/trips/TripDetailPage'));
export const ExpenseDetailPage = lazyWithPreload(() => import('../pages/expenses/ExpenseDetailPage'));
export const NotificationsPage = lazyWithPreload(() => import('../pages/notifications/NotificationsPage'));

// Download page chunks in the background (called from the login page and the layout).
export function prefetchPages() {
  DashboardPage.preload();
  UsersPage.preload();
  TripsPage.preload();
  CreateTripPage.preload();
  PendingApprovalsPage.preload();
  DriverCockpitPage.preload();
  TripSchedulePage.preload();
  TripDetailPage.preload();
  ExpenseDetailPage.preload();
  NotificationsPage.preload();
  RolesPage.preload();
  [VehiclesPage, DriversPage, ExpensesPage, MaintenancePage, ReportsPage, SettingsPage, AuditLogPage].forEach((p) => p.preload());
}
