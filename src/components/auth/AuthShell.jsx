import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';
import { SupabaseConfigNotice } from '../common/UiPrimitives';

export default function AuthShell({ title, subtitle, badge, topSlot, children, footerLinks }) {
  return (
    <div className="min-h-screen ss-peach-glow flex flex-col justify-between p-4 sm:p-8">
      <div className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <BrandLogo />
        <Link to="/" className="text-xs font-semibold text-warm-muted hover:text-olive">
          ← Back to Home
        </Link>
      </div>

      <div className="mx-auto w-full max-w-md my-8">
        <div className="ss-surface rounded-[2rem] p-6 sm:p-8 space-y-5 shadow-warm-lg">
          {topSlot}
          <div className="space-y-1.5">
            {badge && (
              <span className="inline-block rounded-full bg-peach/45 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-charcoal">
                {badge}
              </span>
            )}
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-charcoal">{title}</h1>
            {subtitle && <p className="text-sm text-warm-muted">{subtitle}</p>}
          </div>

          <SupabaseConfigNotice />
          {children}
          {footerLinks && <div className="pt-4 border-t border-sand/80 text-xs text-warm-muted space-y-2">{footerLinks}</div>}
        </div>
      </div>

      <div className="text-center text-xs text-warm-muted">
        SmartServe · Role-Secured Authentication via Supabase Auth & PostgreSQL RLS
      </div>
    </div>
  );
}
