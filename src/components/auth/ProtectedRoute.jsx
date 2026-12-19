import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../common/UiPrimitives';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, profile, loading, getDashboardPath } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen ss-peach-glow flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Verifying your SmartServe session..." />
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    const loginPath = allowedRoles.includes('admin')
      ? '/admin/login'
      : allowedRoles.includes('professional')
      ? '/pro/login'
      : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(profile.role)) {
    return <Navigate to={getDashboardPath(profile.role)} replace />;
  }

  return children;
}
