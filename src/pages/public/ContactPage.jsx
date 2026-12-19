import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { AlertBanner } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { submitComplaint } from '../../services/smartserveApi';
import { getReadableError } from '../../lib/formatters';

export default function ContactPage() {
  const { user, isConfigured } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setStatus({ type: 'error', text: 'Please fill in both subject and message.' });
      return;
    }

    setSending(true);
    setStatus(null);
    try {
      if (user && isConfigured) {
        await submitComplaint({
          filed_by: user.id,
          subject: subject.trim(),
          description: message.trim(),
        });
        setStatus({
          type: 'success',
          text: 'Your support ticket has been logged directly in SmartServe and is visible to administrators.',
        });
      } else {
        setStatus({
          type: 'success',
          text: 'Support inquiry validated. Sign in as a customer or professional to store tracked support tickets directly in Supabase.',
        });
      }
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatus({ type: 'error', text: getReadableError(err) });
    } finally {
      setSending(false);
    }
  };

  return (
    <PublicLayout>
      <section className="ss-peach-glow border-b border-sand/70 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-terracotta">Support & Help</span>
          <h1 className="mt-1 font-display text-4xl font-extrabold text-charcoal">Contact SmartServe</h1>
          <p className="mt-2 max-w-xl text-base text-warm-muted">
            Questions about bookings, professional verification, or platform support? Reach our team here.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="ss-surface rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-charcoal">Platform Support Channels</h2>
            <div className="flex items-start gap-3 text-sm">
              <Mail className="h-5 w-5 text-olive mt-0.5" />
              <div>
                <p className="font-semibold text-charcoal">Email Support</p>
                <p className="text-warm-muted">support@smartserve-project.local</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <Phone className="h-5 w-5 text-olive mt-0.5" />
              <div>
                <p className="font-semibold text-charcoal">Emergency Helpdesk</p>
                <p className="text-warm-muted">Available for active urgent booking coordination</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <MapPin className="h-5 w-5 text-olive mt-0.5" />
              <div>
                <p className="font-semibold text-charcoal">Academic Department</p>
                <p className="text-warm-muted">Department of CSE, B.V. Raju Institute of Technology</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="ss-surface rounded-3xl p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-xl font-bold text-charcoal">Send a Support Message</h2>

            {status && (
              <AlertBanner
                type={status.type}
                title={status.type === 'success' ? 'Message Received' : 'Check Form'}
                message={status.text}
                onClose={() => setStatus(null)}
              />
            )}

            {!user && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-warm-muted mb-1.5">Your Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="ss-input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-warm-muted mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="ss-input"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-warm-muted mb-1.5">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Booking assistance, verification question, or feedback"
                className="ss-input"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-warm-muted mb-1.5">Message</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe how we can help..."
                className="ss-input"
                required
              />
            </div>

            <button type="submit" disabled={sending} className="ss-btn-olive">
              {sending ? 'Submitting...' : 'Send Message'}
              {status?.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </section>
    </PublicLayout>
  );
}
