import React, { useState, useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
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
import MyResumesPage from './pages/MyResumesPage';
import TemplatesPage from './pages/TemplatesPage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import CustomDesignerPage from './pages/CustomDesignerPage';
import CreateResumeModal from './components/features/CreateResumeModal';
import FloatingPathsBackground from './components/ui/floating-paths-background';
import { useResumeStore } from './stores/resumeStore';
import { TemplateType, normalizeTemplateId } from './types/resume';
import { CustomDocument } from './types/customDesigner';
import { getTemplateById } from './components/templates/registry';
import { userPreferencesStorage } from './lib/storage';
import ErrorBoundary from './components/common/ErrorBoundary';

const PENDING_TEMPLATE_KEY = 'rc_pending_template';

function readPendingTemplate(): TemplateType | null {
  try {
    const raw = sessionStorage.getItem(PENDING_TEMPLATE_KEY);
    return raw ? normalizeTemplateId(raw) : null;
  } catch {
    return null;
  }
}

function writePendingTemplate(templateId: TemplateType | null) {
  try {
    if (templateId) {
      sessionStorage.setItem(PENDING_TEMPLATE_KEY, templateId);
    } else {
      sessionStorage.removeItem(PENDING_TEMPLATE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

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
  const location = useLocation();
  if (isLoading) return <SessionLoader />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

function PublicAuthRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <SessionLoader />;
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated, refreshUser } = useAuth();
  const {
    createNewResume,
    createCustomResume,
    selectedTemplate,
    setSelectedTemplate,
  } = useResumeStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [pendingTemplateId, setPendingTemplateId] = useState<TemplateType | null>(() =>
    readPendingTemplate()
  );
  const [showHomeCreateModal, setShowHomeCreateModal] = useState(false);

  // Restore any preserved pending template once user lands back on homepage authenticated
  useEffect(() => {
    if (isAuthenticated && location.pathname === '/' && pendingTemplateId) {
      setSelectedTemplate(pendingTemplateId);
      const timer = setTimeout(() => {
        document.getElementById('templates')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, location.pathname, pendingTemplateId, setSelectedTemplate]);

  // Clear pending banner if user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      setShowHomeCreateModal(false);
    }
  }, [isAuthenticated]);

  const handleAuthSuccess = () => {
    const preserved = readPendingTemplate();
    if (preserved) {
      setSelectedTemplate(preserved);
      setPendingTemplateId(preserved);
      navigate('/', { replace: true });
      return;
    }

    const fromPath = (location.state as { from?: string } | null)?.from;
    const allowedReturnPaths = ['/profile', '/resumes', '/settings', '/templates'];
    if (fromPath && allowedReturnPaths.includes(fromPath)) {
      navigate(fromPath, { replace: true });
      return;
    }

    // Default: always return to the main homepage (never directly to Editor or a separate Dashboard)
    navigate('/', { replace: true });
  };

  const handleLandingStartBuilding = async (templateId?: TemplateType) => {
    if (!isAuthenticated) {
      if (templateId) {
        writePendingTemplate(templateId);
        setPendingTemplateId(templateId);
        userPreferencesStorage.setLastSelectedTemplate(templateId);
      }
      navigate('/login');
      return;
    }

    if (templateId) {
      writePendingTemplate(null);
      setPendingTemplateId(null);
      userPreferencesStorage.setLastSelectedTemplate(templateId);
      const tplDef = getTemplateById(templateId);
      const created = await createNewResume(`${tplDef.name} Resume`, templateId);
      if (created) {
        await refreshUser();
        navigate(`/editor/${created._id}`);
        return;
      }
    }

    // User clicked general "Create Resume" button: open template picker modal so they choose a template first
    setShowHomeCreateModal(true);
  };

  const handleHomeModalCreate = async (title: string, template: TemplateType) => {
    writePendingTemplate(null);
    setPendingTemplateId(null);
    const created = await createNewResume(title, template);
    if (created) {
      setShowHomeCreateModal(false);
      await refreshUser();
      navigate(`/editor/${created._id}`);
    }
  };

  const handleHomeModalCreateCustom = async (
    title: string,
    customDocument: CustomDocument
  ) => {
    writePendingTemplate(null);
    setPendingTemplateId(null);
    const created = await createCustomResume(title, customDocument);
    if (created) {
      setShowHomeCreateModal(false);
      await refreshUser();
      navigate(`/designer/${created._id}`);
    }
  };

  const handleDismissPendingTemplate = () => {
    writePendingTemplate(null);
    setPendingTemplateId(null);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* Global Floating Paths Background Layer */}
      <FloatingPathsBackground />

      {/* Main Application Content */}
      <div className="relative z-[1] min-h-screen">
        <ErrorBoundary
          fallbackTitle="Page Unavailable"
          fallbackMessage="An issue occurred loading this section. You can return to the homepage."
          onReset={() => navigate('/')}
        >
          <Routes>
            {/* Central Main Homepage (both logged-out and logged-in users) */}
            <Route
              path="/"
              element={
                <LandingPage
                  onStartBuilding={handleLandingStartBuilding}
                  onNavigateToDashboard={() => navigate('/')}
                  onNavigateToProfile={() =>
                    navigate(isAuthenticated ? '/profile' : '/login')
                  }
                  onNavigateToLogin={() => navigate('/login')}
                  onNavigateToSignup={() => navigate('/signup')}
                  pendingTemplateId={isAuthenticated ? pendingTemplateId : null}
                  onDismissPendingTemplate={handleDismissPendingTemplate}
                />
              }
            />

            {/* Authentication Routes (Return to main homepage '/' on success) */}
            <Route
              path="/login"
              element={
                <PublicAuthRoute>
                  <LoginPage
                    onLoginSuccess={handleAuthSuccess}
                    onNavigateToSignup={() =>
                      navigate('/signup', { state: location.state })
                    }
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
                    onSignupSuccess={handleAuthSuccess}
                    onNavigateToLogin={() =>
                      navigate('/login', { state: location.state })
                    }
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

            {/* Legacy /dashboard route redirects to Main Homepage */}
            <Route path="/dashboard" element={<Navigate to="/" replace />} />

            {/* Protected Account & Resume Workspace Routes */}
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
                    onBack={() => navigate('/')}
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
                    onBack={() => navigate('/')}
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

            {/* Catch-all fallback to Main Homepage */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ErrorBoundary>
      </div>

      {/* Homepage Create Resume Modal (for authenticated users clicking general "Create Resume") */}
      {isAuthenticated && (
        <CreateResumeModal
          isOpen={showHomeCreateModal}
          onClose={() => setShowHomeCreateModal(false)}
          initialTemplate={pendingTemplateId || selectedTemplate}
          onCreate={handleHomeModalCreate}
          onCreateCustom={handleHomeModalCreateCustom}
        />
      )}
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
