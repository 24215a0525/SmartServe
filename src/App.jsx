import React from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import SmartServeChatbot from './components/chat/SmartServeChatbot';

// Public pages
import HomePage from './pages/public/HomePage';
import ServicesPage from './pages/public/ServicesPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import AboutPage from './pages/public/AboutPage';
import BecomeProPage from './pages/public/BecomeProPage';
import ContactPage from './pages/public/ContactPage';

// Auth pages
import RoleLoginPage from './pages/auth/RoleLoginPage';
import RoleRegisterPage from './pages/auth/RoleRegisterPage';
import ProRegisterPage from './pages/auth/ProRegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Customer portal
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage';
import CustomerServicesPage from './pages/customer/CustomerServicesPage';
import CustomerProfessionalsPage from './pages/customer/CustomerProfessionalsPage';
import CustomerProDetailPage from './pages/customer/CustomerProDetailPage';
import CustomerRecommendationsPage from './pages/customer/CustomerRecommendationsPage';
import CreateBookingPage from './pages/customer/CreateBookingPage';
import CustomerBookingsPage from './pages/customer/CustomerBookingsPage';
import CustomerBookingDetailsPage from './pages/customer/CustomerBookingDetailsPage';
import CustomerLiveTrackingPage from './pages/customer/CustomerLiveTrackingPage';
import CustomerHistoryPage from './pages/customer/CustomerHistoryPage';
import {
  CustomerComplaintsPage,
  CustomerNotificationsPage,
  CustomerProfilePage,
  CustomerReviewsPage,
  CustomerSettingsPage,
} from './pages/customer/CustomerSecondaryPages';

// Professional portal
import ProDashboardPage from './pages/professional/ProDashboardPage';
import ProBookingsPage from './pages/professional/ProBookingsPage';
import ProBookingDetailsPage from './pages/professional/ProBookingDetailsPage';
import {
  ProAvailabilityPage,
  ProEarningsPage,
  ProNotificationsPage,
  ProProfilePage,
  ProReviewsPage,
  ProServicesPricingPage,
  ProSettingsPage,
  ProVerificationPage,
} from './pages/professional/ProSecondaryPages';

// Admin portal
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import {
  AdminBookingsPage,
  AdminComplaintsPage,
  AdminReportsPage,
  AdminReviewsPage,
  AdminServicesPage,
  AdminSettingsPage,
  AdminUsersPage,
  AdminVerificationPage,
} from './pages/admin/AdminManagementPages';

function NotFoundPage() {
  return (
    <div className="min-h-screen ss-peach-glow flex items-center justify-center p-6 text-center">
      <div className="ss-surface rounded-[2rem] p-8 max-w-md space-y-4">
        <p className="font-display text-5xl font-extrabold text-terracotta">404</p>
        <h1 className="font-display text-2xl font-bold text-charcoal">Page Not Found</h1>
        <p className="text-sm text-warm-muted">The SmartServe page you requested could not be found.</p>
        <Link to="/" className="ss-btn-olive">
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Website */}
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/become-a-pro" element={<BecomeProPage />} />
          <Route path="/contact" element={<ContactPage />} />

          {/* Authentication */}
          <Route path="/login" element={<RoleLoginPage role="customer" />} />
          <Route path="/register" element={<RoleRegisterPage role="customer" />} />
          <Route path="/pro/login" element={<RoleLoginPage role="professional" />} />
          <Route path="/pro/register" element={<ProRegisterPage />} />
          <Route path="/admin/login" element={<RoleLoginPage role="admin" />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Customer Portal */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/services"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerServicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/professionals"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerProfessionalsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/professionals/:id"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerProDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/recommendations"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerRecommendationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/history"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/book"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CreateBookingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/bookings"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/bookings/:id"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerBookingDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/tracking"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerLiveTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/tracking/:id"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerLiveTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/notifications"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerNotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/reviews"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerReviewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/complaints"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerComplaintsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/profile"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/settings"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Professional Portal */}
          <Route
            path="/pro/dashboard"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/bookings"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/bookings/:id"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProBookingDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/services"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProServicesPricingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/availability"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProAvailabilityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/verification"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProVerificationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/earnings"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProEarningsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/reviews"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProReviewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/notifications"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProNotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/profile"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro/settings"
            element={
              <ProtectedRoute allowedRoles={['professional']}>
                <ProSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Administrator Portal */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/verifications"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminVerificationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/services"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminServicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/emergency"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminBookingsPage emergencyOnly />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/complaints"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminComplaintsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reviews"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminReviewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <SmartServeChatbot />
      </BrowserRouter>
    </AuthProvider>
  );
}
