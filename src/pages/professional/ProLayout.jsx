import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  Briefcase,
  CalendarClock,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  Navigation,
  Settings,
  Star,
  User,
} from 'lucide-react';
import DashboardShell from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { fetchNotifications, toggleProfessionalAvailability } from '../../services/smartserveApi';

export default function ProLayout({ searchValue, onSearchChange, children }) {
  const { user, roleProfile, refreshProfile } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    fetchNotifications(user.id)
      .then((rows) => setUnreadCount(rows.filter((n) => !n.is_read).length))
      .catch(() => {});
  }, [user]);

  const isOnline = Boolean(roleProfile?.is_available);

  const handleToggleOnline = async () => {
    if (!user?.id || toggling) return;
    setToggling(true);
    setToggleError('');
    try {
      await toggleProfessionalAvailability(user.id, !isOnline);
      await refreshProfile();
    } catch (err) {
      setToggleError(err?.message || 'Unable to update status');
    } finally {
      setToggling(false);
    }
  };

  const navItems = [
    { to: '/pro/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/pro/bookings', label: 'Bookings', icon: ClipboardList },
    { to: '/pro/services', label: 'My Services', icon: Briefcase },
    { to: '/pro/availability', label: 'Availability', icon: CalendarClock },
    { to: '/pro/verification', label: 'Verification', icon: BadgeCheck },
    { to: '/pro/earnings', label: 'Earnings', icon: IndianRupee },
    { to: '/pro/reviews', label: 'Reviews', icon: Star },
    { to: '/pro/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/pro/profile', label: 'Profile', icon: User },
    { to: '/pro/settings', label: 'Settings', icon: Settings },
  ];

  const goOnlineFooter = (
    <div className="rounded-3xl bg-ivory/95 border border-sand p-4 shadow-warm-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-display text-xs font-bold text-charcoal flex items-center gap-1.5">
            <Navigation className="h-3.5 w-3.5 text-olive" />
            Go Online
          </p>
          <p className="text-[11px] text-warm-muted">
            {isOnline ? 'Accepting new bookings' : 'Currently offline'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          disabled={toggling}
          onClick={handleToggleOnline}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            isOnline ? 'bg-olive' : 'bg-sand'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              isOnline ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
      {toggleError && <p className="mt-2 text-[10px] text-terracotta-bright">{toggleError}</p>}
    </div>
  );

  return (
    <DashboardShell
      navItems={navItems}
      unreadCount={unreadCount}
      notificationsPath="/pro/notifications"
      searchValue={searchValue}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search booking requests..."
      sidebarFooter={goOnlineFooter}
    >
      {children}
    </DashboardShell>
  );
}
