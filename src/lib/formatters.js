export function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(isoString) {
  if (!isoString) return 'Not scheduled';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffSec = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hr ago`;
  return `${Math.floor(diffSec / 86400)} d ago`;
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'SS';
}

export function getReadableError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  const raw = typeof err === 'string' ? err : err.message || err.error_description || '';
  if (!raw) return fallback;

  const lower = raw.toLowerCase();
  if (lower.includes('rate limit') || lower.includes('too many requests') || err?.status === 429) {
    return 'Email/auth rate limit reached. Please wait a few minutes before trying again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address using the link sent to your inbox before signing in.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (lower.includes('42501') || lower.includes('permission denied')) {
    return 'Database permission denied (42501). Please run supabase/FULL_SETUP_ORDERED.sql in Supabase SQL Editor.';
  }
  if (lower.includes('pgrst205') || lower.includes('schema cache')) {
    return 'Database table not found in Supabase. Please execute supabase/FULL_SETUP_ORDERED.sql in Supabase SQL Editor.';
  }
  return raw;
}
