import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, Headphones, LogOut, Menu, Search, X } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../lib/formatters';
import { SupabaseConfigNotice } from '../common/UiPrimitives';

export default function DashboardShell({
  navItems = [],
  unreadCount = 0,
  notificationsPath = '/',
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search for services...',
  sidebarFooter,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const renderNav = (onNavigate) => (
    <nav className="space-y-1.5" aria-label="Portal navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-olive text-ivory shadow-warm-sm'
                  : 'text-warm-muted hover:bg-ivory/75 hover:text-charcoal'
              }`
            }
          >
            <span className="flex items-center gap-3">
              {Icon && <Icon className="h-4 w-4 shrink-0" />}
              <span>{item.label}</span>
            </span>
            {item.badge > 0 && (
              <span className="rounded-full bg-terracotta-bright px-2 py-0.5 text-[11px] font-bold text-white">
                {item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  const defaultHelpFooter = (
    <div className="rounded-3xl bg-ivory/90 border border-sand p-4 shadow-warm-sm">
      <div className="flex items-center gap-2.5 text-olive">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-peach/45 text-terracotta-bright">
          <Headphones className="h-4 w-4" />
        </div>
        <div>
          <p className="font-display text-xs font-bold text-charcoal">Need Help?</p>
          <p className="text-[11px] text-warm-muted">Support is here for you.</p>
        </div>
      </div>
      <Link
        to="/contact"
        className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-full bg-cream border border-sand px-3 py-2 text-xs font-semibold text-charcoal hover:bg-sand/50 transition"
      >
        Contact Us →
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen ss-peach-glow flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:justify-between border-r border-sand/80 bg-cream/80 backdrop-blur-md p-5 shrink-0">
        <div>
          <div className="mb-7 px-1">
            <BrandLogo />
          </div>
          {renderNav(() => {})}
        </div>

        <div className="space-y-3 pt-5">
          {sidebarFooter || defaultHelpFooter}
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium text-warm-muted hover:bg-ivory hover:text-terracotta-bright transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-charcoal/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col justify-between bg-cream p-5 shadow-warm-lg">
            <div>
              <div className="mb-6 flex items-center justify-between">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl p-1.5 text-charcoal hover:bg-ivory"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNav(() => setMobileOpen(false))}
            </div>
            <div className="space-y-3 pt-4">
              {sidebarFooter || defaultHelpFooter}
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium text-warm-muted hover:bg-ivory hover:text-terracotta-bright"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-sand/60 bg-ivory/75 backdrop-blur-md px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 max-w-xl">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-2xl border border-sand bg-cream p-2.5 text-charcoal"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              {onSearchChange ? (
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
                  <input
                    type="search"
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full rounded-full border border-sand/80 bg-white/85 py-2.5 pl-11 pr-4 text-sm text-charcoal placeholder:text-warm-muted/70 focus:border-olive focus:outline-none"
                  />
                </div>
              ) : (
                <div className="hidden sm:block text-sm font-medium text-warm-muted">
                  SmartServe {profile?.role ? `· ${profile.role.toUpperCase()} PORTAL` : ''}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Link
                to={notificationsPath}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-sand bg-white/85 text-charcoal hover:bg-cream transition"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-terracotta-bright px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <div className="flex items-center gap-2.5 rounded-full border border-sand bg-white/85 py-1.5 pl-1.5 pr-3.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-olive text-xs font-bold text-ivory">
                  {getInitials(profile?.full_name || 'SmartServe')}
                </div>
                <span className="hidden sm:block text-xs font-semibold text-charcoal max-w-[140px] truncate">
                  {profile?.full_name || 'Account'}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6">
          <SupabaseConfigNotice compact />
          {children}
        </main>
      </div>
    </div>
  );
}
