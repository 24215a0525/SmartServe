import React from 'react';
import { AlertCircle, CheckCircle2, Database, Loader2, ShieldAlert, X } from 'lucide-react';
import { getStatusBadgeStyle } from '../../lib/bookingRules';
import { isSupabaseConfigured } from '../../lib/supabase';

export function StatusBadge({ status, isEmergency = false }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadgeStyle(status)}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {status}
      </span>
      {isEmergency && (
        <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-bright px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
          Emergency
        </span>
      )}
    </span>
  );
}

export function LoadingState({ label = 'Loading SmartServe data...' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-sand/80 bg-ivory/80 py-14 px-6 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-olive mb-3" />
      <p className="text-sm font-medium text-warm-muted">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-sand bg-ivory/75 py-12 px-6 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-olive">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="font-display text-base font-bold text-charcoal">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-warm-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function AlertBanner({ type = 'info', title, message, onClose }) {
  const styles = {
    error: 'border-terracotta-bright/40 bg-terracotta-bright/10 text-charcoal',
    success: 'border-sage bg-sage-soft/60 text-olive-dark',
    warning: 'border-peach bg-peach/35 text-charcoal',
    info: 'border-sand bg-cream text-charcoal',
  };
  const Icon = type === 'error' ? ShieldAlert : type === 'success' ? CheckCircle2 : AlertCircle;

  return (
    <div className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${styles[type] || styles.info}`}>
      <Icon className="h-5 w-5 shrink-0 mt-0.5 text-olive" />
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {message && <p className="text-warm-muted mt-0.5">{message}</p>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-warm-muted hover:bg-white/60"
          aria-label="Dismiss alert"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function SupabaseConfigNotice({ compact = false }) {
  if (isSupabaseConfigured) return null;
  return (
    <div className="rounded-2xl border border-terracotta/35 bg-peach/30 px-4 py-3 text-sm text-charcoal">
      <div className="flex items-start gap-3">
        <Database className="h-5 w-5 shrink-0 text-terracotta-bright mt-0.5" />
        <div>
          <p className="font-semibold">Supabase credentials not configured yet</p>
          {!compact && (
            <p className="mt-0.5 text-xs text-warm-muted leading-relaxed">
              Add <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">VITE_SUPABASE_URL</code> and{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">.env</code> and run the SQL
              migrations in <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">supabase/migrations/</code>.
              SmartServe does not fake database records or authentication when disconnected.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel, loading = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-ivory p-6 shadow-warm-lg border border-sand">
        <h3 className="font-display text-lg font-bold text-charcoal">{title}</h3>
        <p className="mt-2 text-sm text-warm-muted leading-relaxed">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onCancel} className="ss-btn-cream py-2.5 px-5" disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={danger ? 'ss-btn-emergency py-2.5 px-5' : 'ss-btn-olive py-2.5 px-5'}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
