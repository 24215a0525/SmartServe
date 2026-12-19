import React from 'react';
import { Link } from 'react-router-dom';

export default function BrandLogo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-ivory border border-sand shadow-warm-sm transition-transform group-hover:scale-105">
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M5 16.5L18 6l13 10.5V29a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V16.5z"
            stroke="#33312E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 23.5l5-5m0 0a2.8 2.8 0 0 0 3.7-3.7l-1.9 1.9-1.8-1.8 1.9-1.9a2.8 2.8 0 0 0-3.7 3.7l-5 5a2.8 2.8 0 0 0-3.7 3.7l1.9-1.9 1.8 1.8-1.9 1.9a2.8 2.8 0 0 0 3.7-3.7z"
            stroke="#D96B3B"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-tight text-charcoal">
          Smart<span className="text-[#D96B3B]">Serve</span>
        </span>
      )}
    </Link>
  );
}
