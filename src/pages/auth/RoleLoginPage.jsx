import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import AuthShell from '../../components/auth/AuthShell';
import { AlertBanner } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { getReadableError } from '../../lib/formatters';

export default function RoleLoginPage({ role = 'customer' }) {
  const [activeRole, setActiveRole] = useState(role);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { signIn, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setActiveRole(role);
    setError('');
  }, [role]);

  const handleRoleSwitch = (nextRole) => {
    if (nextRole === activeRole) return;
    setActiveRole(nextRole);
    setError('');
    navigate(nextRole === 'professional' ? '/pro/login' : '/login', { replace: true });
  };

  const meta = {
    customer: {
      badge: 'Customer Portal',
      title: 'Welcome back',
      subtitle: 'Sign in to book home services, capture problem photos, and track your professional live.',
      registerPath: '/register',
      registerLabel: 'Create a customer account',
      submitLabel: 'Sign In as Customer',
    },
    professional: {
      badge: 'Service Professional',
      title: 'Professional Sign In',
      subtitle: 'Access your bookings, verification status, service rates, and live location sharing.',
      registerPath: '/pro/register',
      registerLabel: 'Register as Professional',
      submitLabel: 'Sign In as Professional',
    },
    admin: {
      badge: 'Administrator Access',
      title: 'Admin Console Login',
      subtitle: 'Restricted to authorized SmartServe administrators. Public admin registration is disabled.',
      registerPath: null,
      registerLabel: null,
      submitLabel: 'Sign In to Admin Console',
    },
  }[activeRole];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const { profile } = await signIn({
        email: email.trim(),
        password,
        expectedRole: activeRole,
      });
      const fallback = getDashboardPath(profile.role);
      const from = location.state?.from?.pathname;
      navigate(from || fallback, { replace: true });
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const topRoleTabs =
    activeRole === 'admin' ? (
      <div className="flex items-center justify-between rounded-2xl border border-sand bg-cream/90 px-4 py-2.5">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-olive">
          <ShieldCheck className="h-4 w-4 text-terracotta-bright" />
          Administrator Portal
        </span>
        <Link to="/login" className="text-xs font-semibold text-terracotta hover:underline">
          ← Customer / Pro Login
        </Link>
      </div>
    ) : (
      <div
        role="tablist"
        aria-label="Select login role"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-sand bg-cream/95 p-1.5 shadow-warm-sm"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeRole === 'customer'}
          onClick={() => handleRoleSwitch('customer')}
          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all ${
            activeRole === 'customer'
              ? 'bg-olive text-ivory shadow-warm-sm'
              : 'text-charcoal/80 hover:bg-ivory/80 hover:text-charcoal'
          }`}
        >
          <User className="h-4 w-4 shrink-0" />
          <span>Customer Login</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeRole === 'professional'}
          onClick={() => handleRoleSwitch('professional')}
          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all ${
            activeRole === 'professional'
              ? 'bg-terracotta-bright text-white shadow-warm-sm'
              : 'text-charcoal/80 hover:bg-ivory/80 hover:text-charcoal'
          }`}
        >
          <Briefcase className="h-4 w-4 shrink-0" />
          <span>Professional Login</span>
        </button>
      </div>
    );

  return (
    <AuthShell
      topSlot={topRoleTabs}
      badge={meta.badge}
      title={meta.title}
      subtitle={meta.subtitle}
      footerLinks={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/forgot-password" className="font-semibold text-olive hover:underline">
            Forgot password?
          </Link>
          {meta.registerPath && (
            <Link to={meta.registerPath} className="font-semibold text-terracotta hover:underline">
              {meta.registerLabel} →
            </Link>
          )}
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1.5">Email Address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={activeRole === 'professional' ? 'pro@example.com' : 'name@example.com'}
              className="ss-input pl-10"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1.5">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="ss-input pl-10"
              autoComplete="current-password"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={activeRole === 'professional' ? 'ss-btn-emergency w-full py-3' : 'ss-btn-olive w-full'}
        >
          {submitting ? 'Signing in...' : meta.submitLabel}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </AuthShell>
  );
}
