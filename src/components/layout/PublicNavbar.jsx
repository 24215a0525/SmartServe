import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, X, LayoutDashboard, LogOut } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'About', to: '/about' },
  { label: 'Become a Pro', to: '/become-a-pro' },
  { label: 'Contact', to: '/contact' },
];

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { user, profile, signOut, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    setOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-sand/60 bg-ivory/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-olive font-semibold' : 'text-warm-muted hover:text-charcoal'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user && profile ? (
            <>
              <Link to={getDashboardPath(profile.role)} className="ss-btn-olive py-2.5 px-5 text-sm">
                <LayoutDashboard className="h-4 w-4" />
                {profile.role === 'admin'
                  ? 'Admin Portal'
                  : profile.role === 'professional'
                  ? 'Pro Portal'
                  : 'My Dashboard'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="ss-btn-cream py-2.5 px-4 text-sm"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/admin/login"
                className="text-xs font-semibold text-warm-muted hover:text-olive px-2.5 py-2 transition-colors"
              >
                Admin Login
              </Link>
              <Link
                to="/login"
                className="rounded-full bg-cream/90 border border-sand px-5 py-2.5 text-sm font-semibold text-charcoal transition hover:bg-sand/60"
              >
                Login
              </Link>
              <Link to="/register" className="ss-btn-olive py-2.5 px-5 text-sm">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden rounded-2xl border border-sand bg-cream p-2.5 text-charcoal"
          aria-label="Toggle navigation menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-sand bg-ivory px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block rounded-2xl px-4 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-olive text-ivory' : 'text-charcoal hover:bg-cream'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-sand flex flex-col gap-2">
            {user && profile ? (
              <>
                <Link
                  to={getDashboardPath(profile.role)}
                  onClick={() => setOpen(false)}
                  className="ss-btn-olive w-full"
                >
                  Open Dashboard
                </Link>
                <button type="button" onClick={handleLogout} className="ss-btn-cream w-full">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="ss-btn-cream w-full">
                  Login
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="ss-btn-olive w-full">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/admin/login"
                  onClick={() => setOpen(false)}
                  className="text-center text-xs font-semibold text-warm-muted hover:text-olive py-2"
                >
                  Admin Login
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
