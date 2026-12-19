import React from 'react';
import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  CalendarCheck,
  LayoutDashboard,
  MessageSquareWarning,
  Settings,
  Siren,
  Star,
  Users,
} from 'lucide-react';
import DashboardShell from '../../components/layout/DashboardShell';

export default function AdminLayout({ searchValue, onSearchChange, pendingCount = 0, children }) {
  const navItems = [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/verifications', label: 'Verifications', icon: BadgeCheck, badge: pendingCount },
    { to: '/admin/users', label: 'Users & Pros', icon: Users },
    { to: '/admin/services', label: 'Services', icon: Briefcase },
    { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
    { to: '/admin/emergency', label: 'Emergency Queue', icon: Siren },
    { to: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
    { to: '/admin/reviews', label: 'Reviews', icon: Star },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      notificationsPath="/admin/verifications"
      searchValue={searchValue}
      onSearchChange={onSearchChange}
      searchPlaceholder="Filter users, bookings, or complaints..."
    >
      {children}
    </DashboardShell>
  );
}
