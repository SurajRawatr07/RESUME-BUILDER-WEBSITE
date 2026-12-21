import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider } from './context/ThemeContext';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import LandingPage from './pages/LandingPage';
import EditorPage from './pages/EditorPage';
import ProfilePage from './pages/ProfilePage';
import DashboardPage from './pages/DashboardPage';
import MyResumesPage from './pages/MyResumesPage';
import TemplatesPage from './pages/TemplatesPage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import CustomDesignerPage from './pages/CustomDesignerPage';
import FloatingPathsBackground from './components/ui/floating-paths-background';
import { useResumeStore } from './stores/resumeStore';
import { TemplateType } from './types/resume';
import ErrorBoundary from './components/common/ErrorBoundary';

function SessionLoader() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white dark:bg-[#111111] text-slate-600 dark:text-neutral-300">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading workspace...</p>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <SessionLoader />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function PublicAuthRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <SessionLoader />;
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated, refreshUser } = useAuth();
  const { createNewResume } = useResumeStore();
  const navigate = useNavigate();

  const handleLandingStartBuilding = async (templateId?: TemplateType) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (templateId) {
      const created = await createNewResume('Untitled Resume', templateId);
      if (created) {
        await refreshUser();
        navigate(`/editor/${created._id}`);
        return;
      }
    }

    navigate('/templates');
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* Global Floating Paths Background Layer */}
      <FloatingPathsBackground />

      {/* Main Application Content */}
      <div className="relative z-[1] min-h-screen">
        <ErrorBoundary
          fallbackTitle="Page Unavailable"
          fallbackMessage="An issue occurred loading this section. You can return to the dashboard or homepage."
          onReset={() => navigate(isAuthenticated ? '/dashboard' : '/')}
        >
          <Routes>
            {/* Public Landing Page */}
            <Route
              path="/"
              element={
                <LandingPage
                  onStartBuilding={handleLandingStartBuilding}
                  onNavigateToDashboard={() =>
                    navigate(isAuthenticated ? '/dashboard' : '/login')
                  }
                  onNavigateToProfile={() =>
                    navigate(isAuthenticated ? '/profile' : '/login')
                  }
                  onNavigateToLogin={() => navigate('/login')}
                />
              }
            />

            {/* Authentication Routes (Redirect to /dashboard on success) */}
            <Route
              path="/login"
              element={
                <PublicAuthRoute>
                  <LoginPage
                    onLoginSuccess={() => navigate('/dashboard', { replace: true })}
                    onNavigateToSignup={() => navigate('/signup')}
                    onNavigateToForgotPassword={() => navigate('/forgot-password')}
                    onBackToHome={() => navigate('/')}
                  />
                </PublicAuthRoute>
              }
            />

            <Route
              path="/signup"
              element={
                <PublicAuthRoute>
                  <SignupPage
                    onSignupSuccess={() => navigate('/dashboard', { replace: true })}
                    onNavigateToLogin={() => navigate('/login')}
                    onBackToHome={() => navigate('/')}
                  />
                </PublicAuthRoute>
              }
            />

            <Route
              path="/forgot-password"
              element={
                <PublicAuthRoute>
                  <ForgotPasswordPage
                    onNavigateToLogin={() => navigate('/login')}
                    onBackToHome={() => navigate('/')}
                  />
                </PublicAuthRoute>
              }
            />

            {/* Authenticated Workspace Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/resumes"
              element={
                <ProtectedRoute>
                  <MyResumesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/templates"
              element={
                <ProtectedRoute>
                  <TemplatesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <AccountSettingsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/editor"
              element={
                <ProtectedRoute>
                  <EditorPage
                    onBack={() => navigate('/dashboard')}
                    onNavigateToProfile={() => navigate('/profile')}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/editor/:resumeId"
              element={
                <ProtectedRoute>
                  <EditorPage
                    onBack={() => navigate('/dashboard')}
                    onNavigateToProfile={() => navigate('/profile')}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/designer"
              element={
                <ProtectedRoute>
                  <CustomDesignerPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/designer/:resumeId"
              element={
                <ProtectedRoute>
                  <CustomDesignerPage />
                </ProtectedRoute>
              }
            />

            {/* Catch-all fallback */}
            <Route
              path="*"
              element={
                <Navigate to={isAuthenticated ? '/dashboard' : '/'} replace />
              }
            />
          </Routes>
        </ErrorBoundary>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary
      fallbackTitle="Application Error"
      fallbackMessage="Something went wrong while running Resume Craft. You can refresh or try again."
    >
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
