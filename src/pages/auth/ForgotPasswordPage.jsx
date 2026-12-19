import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send } from 'lucide-react';
import AuthShell from '../../components/auth/AuthShell';
import { AlertBanner } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { getReadableError } from '../../lib/formatters';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const { requestPasswordReset } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSent(false);
    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Password Recovery"
      title="Forgot your password?"
      subtitle="Enter your registered email address and Supabase Auth will send a recovery link."
      footerLinks={
        <Link to="/login" className="font-semibold text-olive hover:underline">
          ← Return to Login
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
        {sent && (
          <AlertBanner
            type="success"
            title="Reset email sent"
            message="Open the password reset link in your email to choose a new password."
          />
        )}

        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1.5">Email Address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="ss-input pl-10"
              required
            />
          </div>
        </div>

        <button type="submit" disabled={submitting} className="ss-btn-olive w-full">
          {submitting ? 'Sending link...' : 'Send Reset Link'}
          <Send className="h-4 w-4" />
        </button>
      </form>
    </AuthShell>
  );
}
