import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';

export default function PublicFooter() {
  return (
    <footer className="border-t border-sand bg-cream/75">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <BrandLogo />
            <p className="mt-4 text-sm text-warm-muted leading-relaxed">
              SmartServe connects households with verified local professionals using transparent AI matching,
              problem photo capture, emergency dispatch, and permission-based live GPS tracking.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-charcoal">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-warm-muted">
              <li><Link to="/services" className="hover:text-olive">Explore Services</Link></li>
              <li><Link to="/how-it-works" className="hover:text-olive">How It Works</Link></li>
              <li><Link to="/about" className="hover:text-olive">About SmartServe</Link></li>
              <li><Link to="/contact" className="hover:text-olive">Contact & Support</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-charcoal">Access Portals</h4>
            <ul className="mt-3 space-y-2 text-sm text-warm-muted">
              <li><Link to="/login" className="hover:text-olive">Customer Login</Link></li>
              <li><Link to="/register" className="hover:text-olive">Customer Sign Up</Link></li>
              <li><Link to="/pro/login" className="hover:text-olive">Professional Login</Link></li>
              <li><Link to="/pro/register" className="hover:text-olive">Become a Professional</Link></li>
              <li><Link to="/admin/login" className="hover:text-olive">Administrator Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-charcoal">Academic & Technical</h4>
            <p className="mt-3 text-xs text-warm-muted leading-relaxed">
              B.Tech CSE Major Project — Built with React, Vite, Tailwind CSS, Three.js (R3F & Drei), GSAP,
              Framer Motion, Leaflet, and Supabase (Auth, PostgreSQL, RLS, Storage & Realtime).
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-sand pt-6 text-xs text-warm-muted">
          <p>© {new Date().getFullYear()} SmartServe — AI-Based Home Service Platform.</p>
          <p>Real-time GPS & camera access are strictly permission-based.</p>
        </div>
      </div>
    </footer>
  );
}
