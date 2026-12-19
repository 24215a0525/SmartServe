import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Lock, Mail, MapPin, Phone, User } from 'lucide-react';
import AuthShell from '../../components/auth/AuthShell';
import { AlertBanner } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { getReadableError } from '../../lib/formatters';

export default function RoleRegisterPage({ role = 'customer' }) {
  const isPro = role === 'professional';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [serviceCity, setServiceCity] = useState('');
  const [headline, setHeadline] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const { signUp } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Please enter your full name, a valid email, and a password of at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phone: phone.trim(),
        role,
        serviceCity: serviceCity.trim(),
        headline: headline.trim(),
      });

      if (data?.session) {
        setSuccessMsg('Account created and signed in! You can proceed to your dashboard.');
      } else {
        setSuccessMsg(
          'Registration successful! Check your email inbox for a verification link before signing in.'
        );
      }
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge={isPro ? 'Professional Onboarding' : 'Customer Registration'}
      title={isPro ? 'Apply as a Service Pro' : 'Create your SmartServe account'}
      subtitle={
        isPro
          ? 'Create your account, then upload ID & skill documents for admin verification.'
          : 'Sign up to request normal or emergency home services with AI matching.'
      }
      footerLinks={
        <div className="flex items-center justify-between">
          <span>Already have an account?</span>
          <Link to={isPro ? '/pro/login' : '/login'} className="font-semibold text-olive hover:underline">
            Sign in instead →
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
        {successMsg && <AlertBanner type="success" title="Check Your Account" message={successMsg} />}

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">Full Name</label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="ss-input pl-10"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="ss-input pl-10"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-warm-muted mb-1">Phone Number</label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className="ss-input pl-10"
              />
            </div>
          </div>
        </div>

        {isPro && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-warm-muted mb-1">Primary Specialty</label>
              <div className="relative">
                <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Licensed Electrician"
                  className="ss-input pl-10"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-warm-muted mb-1">Service City</label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
                <input
                  type="text"
                  value={serviceCity}
                  onChange={(e) => setServiceCity(e.target.value)}
                  placeholder="e.g. Hyderabad"
                  className="ss-input pl-10"
                />
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">Password (min 6 chars)</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="ss-input pl-10"
              minLength={6}
              required
            />
          </div>
        </div>

        <button type="submit" disabled={submitting} className="ss-btn-olive w-full">
          {submitting ? 'Creating account...' : isPro ? 'Register as Professional' : 'Create Account'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </AuthShell>
  );
}
