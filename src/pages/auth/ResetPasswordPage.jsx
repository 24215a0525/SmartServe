import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import AuthShell from '../../components/auth/AuthShell';
import { AlertBanner } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { getReadableError } from '../../lib/formatters';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await updatePassword(password);
      setDone(true);
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Security Update"
      title="Set a new password"
      subtitle="Choose a strong new password for your SmartServe account."
      footerLinks={
        <Link to="/login" className="font-semibold text-olive hover:underline">
          ← Back to Login
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
        {done && (
          <AlertBanner
            type="success"
            title="Password updated"
            message="Redirecting you to login..."
          />
        )}

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1.5">New Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="ss-input pl-10"
              minLength={6}
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1.5">Confirm Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="ss-input pl-10"
              minLength={6}
              required
            />
          </div>
        </div>

        <button type="submit" disabled={submitting || done} className="ss-btn-olive w-full">
          {submitting ? 'Updating...' : 'Update Password'}
          <CheckCircle2 className="h-4 w-4" />
        </button>
      </form>
    </AuthShell>
  );
}
