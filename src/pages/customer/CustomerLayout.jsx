import React, { useEffect, useState } from 'react';
import {
  Bell,
  BrainCircuit,
  CalendarCheck,
  Compass,
  Grid2x2,
  History,
  LayoutDashboard,
  MapPin,
  MessageSquareWarning,
  Settings,
  Star,
  User,
  Users,
} from 'lucide-react';
import DashboardShell from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { fetchNotifications } from '../../services/smartserveApi';

export default function CustomerLayout({ searchValue, onSearchChange, children }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    fetchNotifications(user.id)
      .then((rows) => setUnreadCount(rows.filter((n) => !n.is_read).length))
      .catch(() => {});
  }, [user]);

  const navItems = [
    { to: '/customer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/customer/services', label: 'Browse Services', icon: Grid2x2 },
    { to: '/customer/professionals', label: 'Find Professionals', icon: Users },
    { to: '/customer/recommendations', label: 'AI Recommendations', icon: BrainCircuit },
    { to: '/customer/book', label: 'Book a Service', icon: Compass },
    { to: '/customer/bookings', label: 'My Bookings', icon: CalendarCheck },
    { to: '/customer/tracking', label: 'Live Tracking', icon: MapPin },
    { to: '/customer/history', label: 'Booking History', icon: History },
    { to: '/customer/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/customer/reviews', label: 'Reviews', icon: Star },
    { to: '/customer/complaints', label: 'Complaints', icon: MessageSquareWarning },
    { to: '/customer/profile', label: 'Profile', icon: User },
    { to: '/customer/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      unreadCount={unreadCount}
      notificationsPath="/customer/notifications"
      searchValue={searchValue}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search for services or bookings..."
    >
      {children}
    </DashboardShell>
  );
}
