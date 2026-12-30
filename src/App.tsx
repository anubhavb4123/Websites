import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { HomePage } from './pages/public/HomePage';
import { CompliancePage } from './pages/public/CompliancePage';
import { StockPage } from './pages/public/StockPage';
import { AboutPage } from './pages/public/AboutPage';

// Lazy-load QR poster & entire Admin Panel so public visitors on slow 4G download minimal JS.
const QrPage = lazy(() =>
  import('./pages/public/QrPage').then((m) => ({ default: m.QrPage }))
);
const AdminLayout = lazy(() =>
  import('./components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminStoreSettingsPage = lazy(() =>
  import('./pages/admin/AdminStoreSettingsPage').then((m) => ({ default: m.AdminStoreSettingsPage }))
);
const AdminLicenceSettingsPage = lazy(() =>
  import('./pages/admin/AdminLicenceSettingsPage').then((m) => ({ default: m.AdminLicenceSettingsPage }))
);
const AdminPharmacistSettingsPage = lazy(() =>
  import('./pages/admin/AdminPharmacistSettingsPage').then((m) => ({ default: m.AdminPharmacistSettingsPage }))
);
const AdminInventoryPage = lazy(() =>
  import('./pages/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage }))
);
const AdminQrPage = lazy(() =>
  import('./pages/admin/AdminQrPage').then((m) => ({ default: m.AdminQrPage }))
);

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <Suspense fallback={<LoadingSpinner label="Loading page..." />}>
              <Routes>
                {/* Public Compliance Website */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/compliance" element={<CompliancePage />} />
                  <Route path="/licence" element={<Navigate to="/compliance" replace />} />
                  <Route path="/stock" element={<StockPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<Navigate to="/about" replace />} />
                  <Route path="/qr" element={<QrPage />} />
                </Route>

                {/* Admin Auth */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Protected Admin Panel */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="inventory" element={<AdminInventoryPage />} />
                  <Route path="store" element={<AdminStoreSettingsPage />} />
                  <Route path="licence" element={<AdminLicenceSettingsPage />} />
                  <Route path="pharmacist" element={<AdminPharmacistSettingsPage />} />
                  <Route path="qr" element={<AdminQrPage />} />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </StoreProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
