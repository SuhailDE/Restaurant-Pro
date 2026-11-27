import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ToastContainer from './components/common/ToastContainer.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import KitchenLayout from './layouts/KitchenLayout.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage.jsx';
import AdminCouponsPage from './pages/admin/AdminCouponsPage.jsx';
import AdminCustomersPage from './pages/admin/AdminCustomersPage.jsx';
import AdminFoodsPage from './pages/admin/AdminFoodsPage.jsx';
import AdminOrdersPage from './pages/admin/AdminOrdersPage.jsx';
import AdminOverviewPage from './pages/admin/AdminOverviewPage.jsx';
import AdminReportsPage from './pages/admin/AdminReportsPage.jsx';
import AdminReservationsPage from './pages/admin/AdminReservationsPage.jsx';
import AdminReviewsPage from './pages/admin/AdminReviewsPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import CheckoutPage from './pages/customer/CheckoutPage.jsx';
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage.jsx';
import KitchenDashboardPage from './pages/kitchen/KitchenDashboardPage.jsx';
import FoodDetailsPage from './pages/public/FoodDetailsPage.jsx';
import HomePage from './pages/public/HomePage.jsx';
import MenuPage from './pages/public/MenuPage.jsx';
import ReservationPage from './pages/public/ReservationPage.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import { useAuthStore } from './store/useAuthStore.js';

export default function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        {/* Public & Customer Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/menu/:id" element={<FoodDetailsPage />} />
          <Route path="/reservations" element={<ReservationPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Authenticated Customer Routes */}
          <Route element={<ProtectedRoute allowedRoles={['customer', 'admin', 'kitchen']} />}>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/dashboard" element={<CustomerDashboardPage />} />
          </Route>
        </Route>

        {/* Kitchen Staff & Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['kitchen', 'admin']} />}>
          <Route path="/kitchen" element={<KitchenLayout />}>
            <Route index element={<KitchenDashboardPage />} />
          </Route>
        </Route>

        {/* Admin Dashboard Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="foods" element={<AdminFoodsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="reservations" element={<AdminReservationsPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
