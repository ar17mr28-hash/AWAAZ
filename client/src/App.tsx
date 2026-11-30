import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { PortalLayout } from './layouts/PortalLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { AboutPage } from './pages/AboutPage';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage';
import { AdminComplaintDetailPage } from './pages/AdminComplaintDetailPage';
import { AdminComplaintsPage } from './pages/AdminComplaintsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminDepartmentsPage } from './pages/AdminDepartmentsPage';
import { CitizenDashboardPage } from './pages/CitizenDashboardPage';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage';
import { ComplaintsListPage } from './pages/ComplaintsListPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportComplaintPage } from './pages/ReportComplaintPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* PUBLIC ROUTES */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* CITIZEN ROUTES */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={['CITIZEN', 'ADMIN', 'DEPARTMENT_OFFICER']}>
                    <PortalLayout mode="citizen" />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<CitizenDashboardPage />} />
                <Route path="/report" element={<ReportComplaintPage />} />
                <Route path="/complaints" element={<ComplaintsListPage />} />
                <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>

              {/* ADMIN ROUTES */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'DEPARTMENT_OFFICER']}>
                    <PortalLayout mode="admin" />
                  </ProtectedRoute>
                }
              >
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/complaints" element={<AdminComplaintsPage />} />
                <Route path="/admin/complaints/:id" element={<AdminComplaintDetailPage />} />
                <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
                <Route path="/admin/departments" element={<AdminDepartmentsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
