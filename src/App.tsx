import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider } from './context/ThemeContext';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import LandingPage from './pages/LandingPage';
import NotFoundPage from './pages/NotFoundPage';
import FloatingPathsBackground from './components/ui/floating-paths-background';
import { useResumeStore } from './stores/resumeStore';
import { TemplateType, normalizeTemplateId } from './types/resume';
import { CustomDocument } from './types/customDesigner';
import { getTemplateById } from './components/templates/registry';
import { userPreferencesStorage } from './lib/storage';
import { api } from './lib/api';
import ErrorBoundary from './components/common/ErrorBoundary';

// Code-split heavy authenticated workspace pages so the public homepage & auth pages load fast and stay isolated from editor-only dependencies
const EditorPage = lazy(() => import('./pages/EditorPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const MyResumesPage = lazy(() => import('./pages/MyResumesPage'));
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'));
const AccountSettingsPage = lazy(() => import('./pages/AccountSettingsPage'));
const CustomDesignerPage = lazy(() => import('./pages/CustomDesignerPage'));
const CreateResumeModal = lazy(() => import('./components/features/CreateResumeModal'));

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
  const { isAuthenticated, refreshUser, logout } = useAuth();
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
  const isCreatingRef = useRef(false);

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

  // Clear pending modal if user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      setShowHomeCreateModal(false);
    }
  }, [isAuthenticated]);

  // Keep page <title> and canonical URL accurate for SEO & browser tabs
  useEffect(() => {
    const path = location.pathname;
    const titleMap: Record<string, string> = {
      '/': 'Resume Craft – Professional ATS-Friendly Resume Builder',
      '/login': 'Sign In – Resume Craft',
      '/signup': 'Create Account – Resume Craft',
      '/forgot-password': 'Reset Password – Resume Craft',
      '/profile': 'My Profile – Resume Craft',
      '/resumes': 'My Resumes – Resume Craft',
      '/templates': 'Resume Templates – Resume Craft',
      '/settings': 'Account Settings – Resume Craft',
    };
    if (path.startsWith('/editor')) {
      document.title = 'Resume Editor – Resume Craft';
    } else if (path.startsWith('/designer')) {
      document.title = 'Custom Resume Designer – Resume Craft';
    } else {
      document.title = titleMap[path] || 'Page Not Found – Resume Craft';
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical && typeof window !== 'undefined') {
      canonical.setAttribute('href', `${window.location.origin}${path}`);
    }
  }, [location.pathname]);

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
        const normalized = normalizeTemplateId(templateId);
        writePendingTemplate(normalized);
        setPendingTemplateId(normalized);
        setSelectedTemplate(normalized);
        userPreferencesStorage.setLastSelectedTemplate(normalized);
      }
      navigate('/login');
      return;
    }

    if (templateId) {
      if (isCreatingRef.current) return;
      isCreatingRef.current = true;
      try {
        const normalized = normalizeTemplateId(templateId);
        setSelectedTemplate(normalized);
        userPreferencesStorage.setLastSelectedTemplate(normalized);
        const tplDef = getTemplateById(normalized);
        const created = await createNewResume(`${tplDef.name} Resume`, normalized);
        if (created) {
          writePendingTemplate(null);
          setPendingTemplateId(null);
          await refreshUser();
          navigate(`/editor/${created._id}`);
          return;
        }

        // Verify whether local session expired or was cleared
        const sessionCheck = await api.auth.getMe();
        if (!sessionCheck.success || !sessionCheck.user) {
          writePendingTemplate(normalized);
          setPendingTemplateId(normalized);
          await logout();
          navigate('/login');
          return;
        }
      } finally {
        isCreatingRef.current = false;
      }
    }

    // User clicked general "Create Resume" button: open template picker modal so they choose a template first
    setShowHomeCreateModal(true);
  };

  const handleHomeModalCreate = async (title: string, template: TemplateType) => {
    const normalized = normalizeTemplateId(template);
    setSelectedTemplate(normalized);
    const created = await createNewResume(title, normalized);
    if (!created) {
      const sessionCheck = await api.auth.getMe();
      if (!sessionCheck.success || !sessionCheck.user) {
        writePendingTemplate(normalized);
        setPendingTemplateId(normalized);
        setShowHomeCreateModal(false);
        await logout();
        navigate('/login');
        return;
      }
      throw new Error('Could not create your resume. Please try again.');
    }
    writePendingTemplate(null);
    setPendingTemplateId(null);
    setShowHomeCreateModal(false);
    await refreshUser();
    navigate(`/editor/${created._id}`);
  };

  const handleHomeModalCreateCustom = async (
    title: string,
    customDocument: CustomDocument
  ) => {
    const created = await createCustomResume(title, customDocument);
    if (!created) {
      const sessionCheck = await api.auth.getMe();
      if (!sessionCheck.success || !sessionCheck.user) {
        setShowHomeCreateModal(false);
        await logout();
        navigate('/login');
        return;
      }
      throw new Error('Could not create your custom resume. Please try again.');
    }
    writePendingTemplate(null);
    setPendingTemplateId(null);
    setShowHomeCreateModal(false);
    await refreshUser();
    navigate(`/designer/${created._id}`);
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
          <Suspense fallback={<SessionLoader />}>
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

            {/* Proper 404 Not Found handling */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>

      {/* Homepage Create Resume Modal (for authenticated users clicking general "Create Resume") */}
      {isAuthenticated && showHomeCreateModal && (
        <ErrorBoundary
          fallbackTitle="Could not open template selector"
          fallbackMessage="Please close and try again."
          onReset={() => setShowHomeCreateModal(false)}
        >
          <Suspense fallback={null}>
            <CreateResumeModal
              isOpen={showHomeCreateModal}
              onClose={() => setShowHomeCreateModal(false)}
              initialTemplate={pendingTemplateId || selectedTemplate}
              onCreate={handleHomeModalCreate}
              onCreateCustom={handleHomeModalCreateCustom}
            />
          </Suspense>
        </ErrorBoundary>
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
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <AuthProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
