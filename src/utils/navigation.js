import {
  LayoutDashboard,
  Users,
  Compass,
  FilePlus,
  Calendar,
  Truck,
  ShieldCheck,
  KeyRound,
  CarFront,
  IdCard,
  Receipt,
  Wrench,
  BarChart3,
  Settings,
  ScrollText,
  Bell,
} from 'lucide-react';

// Every item is shown only if the user's role has one of `permissions`
// (granted in Role Management). The same keys guard the routes and the API.
export const DASHBOARD_PERMISSIONS = ['dashboard.overview', 'dashboard.admin', 'dashboard.dispatch', 'dashboard.driver', 'dashboard.finance', 'dashboard.maintenance'];

export const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, permissions: DASHBOARD_PERMISSIONS }],
  },
  {
    title: 'Fleet',
    items: [
      { label: 'Vehicles', path: '/vehicles', icon: CarFront, permissions: ['vehicles.view'] },
      { label: 'Drivers', path: '/drivers', icon: IdCard, permissions: ['drivers.view'] },
      { label: 'Maintenance', path: '/maintenance', icon: Wrench, permissions: ['maintenance.view'] },
    ],
  },
  {
    title: 'Trips',
    items: [
      { label: 'Trip Management', path: '/trips', icon: Compass, permissions: ['trips.view', 'trips.viewAll'], exact: true },
      { label: 'New Trip Request', path: '/trips/create', icon: FilePlus, permissions: ['trips.create'] },
      { label: 'Pending Approvals', path: '/trips/approvals', icon: ShieldCheck, permissions: ['trips.approve'] },
      { label: 'Trip Schedule', path: '/trips/schedule', icon: Calendar, permissions: ['trips.view', 'trips.viewAll'] },
      { label: 'My Trips & Driving', path: '/trips/driver', icon: Truck, permissions: ['trips.viewOwn'] },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Fuel & Expenses', path: '/expenses', icon: Receipt, permissions: ['expenses.view', 'expenses.submit'] },
      { label: 'Reports', path: '/reports', icon: BarChart3, permissions: ['reports.view'] },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'User Management', path: '/users', icon: Users, permissions: ['users.view'] },
      { label: 'Role Management', path: '/roles', icon: KeyRound, permissions: ['roles.view'] },
      { label: 'Settings', path: '/settings', icon: Settings, permissions: ['settings.edit'] },
      { label: 'Audit Log', path: '/audit', icon: ScrollText, permissions: ['audit.view'] },
    ],
  },
];

// Pages without a sidebar item still get a proper top-bar title
const EXTRA_TITLES = [{ path: '/notifications', label: 'Notifications', icon: Bell }];

export function getNavForUser(user) {
  if (!user) return [];
  const isSuperAdmin = user.role === 'super_admin';
  const userPermissions = user.permissions || [];

  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => {
      if (isSuperAdmin) return true;
      if (item.permissions) {
        return item.permissions.some((p) => userPermissions.includes(p));
      }
      return true;
    }),
  })).filter((section) => section.items.length > 0);
}

// Title shown in the top bar for the current route (longest matching path wins).
export function getRouteTitle(pathname) {
  if (/^\/trips\/[a-f0-9]{24}$/i.test(pathname)) return 'Trip details';
  if (/^\/expenses\/[a-f0-9]{24}$/i.test(pathname)) return 'Expense details';
  const all = [...NAV_SECTIONS.flatMap((s) => s.items), ...EXTRA_TITLES].sort((a, b) => b.path.length - a.path.length);
  const match = all.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
  return match ? match.label : 'FleetPro';
}
