import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';
import CinematicLayout from '../layouts/CinematicLayout';
import LoginPage from '../pages/auth/LoginPage';
import NotFoundPage from '../pages/errors/NotFoundPage';
import UnauthorizedPage from '../pages/errors/UnauthorizedPage';
// Code-split heavy pages (charts, tables) so the login screen loads fast;
// they're preloaded in the background so navigation never waits.
import {
  DashboardPage,
  UsersPage,
  TripsPage,
  CreateTripPage,
  PendingApprovalsPage,
  DriverCockpitPage,
  TripSchedulePage,
  TripDetailPage,
  ExpenseDetailPage,
  NotificationsPage,
  RolesPage,
  VehiclesPage,
  DriversPage,
  ExpensesPage,
  MaintenancePage,
  ReportsPage,
  SettingsPage,
  AuditLogPage,
} from './prefetch';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<CinematicLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* User Management */}
          <Route element={<ProtectedRoute permissions={['users.view']} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>

          {/* Fleet */}
          <Route element={<ProtectedRoute permissions={['vehicles.view']} />}>
            <Route path="/vehicles" element={<VehiclesPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['drivers.view']} />}>
            <Route path="/drivers" element={<DriversPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['maintenance.view']} />}>
            <Route path="/maintenance" element={<MaintenancePage />} />
          </Route>

          {/* Finance & intelligence */}
          <Route element={<ProtectedRoute permissions={['expenses.view', 'expenses.submit']} />}>
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/expenses/:id" element={<ExpenseDetailPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['reports.view']} />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>

          {/* Governance */}
          <Route element={<ProtectedRoute permissions={['settings.edit']} />}>
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['audit.view']} />}>
            <Route path="/audit" element={<AuditLogPage />} />
          </Route>

          {/* Roles & permissions */}
          <Route element={<ProtectedRoute permissions={['roles.view']} />}>
            <Route path="/roles" element={<RolesPage />} />
          </Route>

          {/* Trip Operations */}
          <Route element={<ProtectedRoute permissions={['trips.create']} />}>
            <Route path="/trips/create" element={<CreateTripPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['trips.view', 'trips.viewAll']} />}>
            <Route path="/trips" element={<TripsPage />} />
            <Route path="/trips/schedule" element={<TripSchedulePage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['trips.approve']} />}>
            <Route path="/trips/approvals" element={<PendingApprovalsPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['trips.viewOwn']} />}>
            <Route path="/trips/driver" element={<DriverCockpitPage />} />
          </Route>

          {/* Full trip page. Drivers may open their own trips; the API enforces that. */}
          <Route element={<ProtectedRoute permissions={['trips.view', 'trips.viewAll', 'trips.viewOwn']} />}>
            <Route path="/trips/:id" element={<TripDetailPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
