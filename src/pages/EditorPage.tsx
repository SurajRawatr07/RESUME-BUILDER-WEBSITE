import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Download,
  FileCheck,
  FileText,
  FileDown,
  Printer,
  Save,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useResumeStore } from '@/stores/resumeStore';
import { useTheme } from '@/context/ThemeContext';
import ResumeForm from '@/components/features/ResumeForm';
import ResumePreview from '@/components/features/ResumePreview';
import TemplateSelector from '@/components/features/TemplateSelector';
import FeatureHubModal, { FeatureModalTab } from '@/components/features/FeatureHubModal';
import ResumeReadinessModal from '@/components/features/ResumeReadinessModal';
import { ResumeVersion } from '@/lib/storage';
import BrandWordmark from '@/components/ui/BrandWordmark';
import GlowingShadow from '@/components/ui/GlowingShadow';
import { exportToPDF, exportToDOCX } from '@/lib/utils';

interface EditorPageProps {
  onBack: () => void;
  onNavigateToProfile?: () => void;
}

export default function EditorPage({ onBack }: EditorPageProps) {
  const { resumeId } = useParams<{ resumeId?: string }>();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const {
    currentResumeId,
    currentResumeTitle,
    setCurrentResumeTitle,
    resumeData,
    setResumeData,
    selectedTemplate,
    setSelectedTemplate,
    atsScore,
    isSaving,
    loadResumeById,
    saveCurrentResume,
    fetchUserResumes,
    selectResumeToEdit,
    createNewResume,
  } = useResumeStore();

  const [isLoadingResume, setIsLoadingResume] = useState<boolean>(
    () => Boolean(resumeId && resumeId !== currentResumeId)
  );
  const [notFound, setNotFound] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<'idle' | 'saved'>('idle');

  useEffect(() => {
    let cancelled = false;

    const syncResume = async () => {
      if (resumeId) {
        if (resumeId === currentResumeId) {
          setNotFound(false);
          setIsLoadingResume(false);
          return;
        }
        setIsLoadingResume(true);
        setNotFound(false);
        const loaded = await loadResumeById(resumeId);
        if (!cancelled) {
          setNotFound(!loaded);
          setIsLoadingResume(false);
        }
        return;
      }

      // Visiting /editor without an ID: ensure a resume is loaded or created
      if (!currentResumeId) {
        setIsLoadingResume(true);
        const list = await fetchUserResumes();
        if (cancelled) return;
        const firstTemplateResume = list.find((r) => r.editorMode !== 'custom');
        if (firstTemplateResume) {
          selectResumeToEdit(firstTemplateResume);
          navigate(`/editor/${firstTemplateResume._id}`, { replace: true });
        } else {
          const created = await createNewResume('My Resume', selectedTemplate);
          if (!cancelled && created) {
            navigate(`/editor/${created._id}`, { replace: true });
          }
        }
        if (!cancelled) {
          setIsLoadingResume(false);
        }
      }
    };

    syncResume();
    return () => {
      cancelled = true;
    };
  }, [
    resumeId,
    currentResumeId,
    loadResumeById,
    fetchUserResumes,
    selectResumeToEdit,
    createNewResume,
    selectedTemplate,
    navigate,
  ]);

  const handleManualSave = async () => {
    const ok = await saveCurrentResume();
    if (ok) {
      setSaveFeedback('saved');
      setTimeout(() => setSaveFeedback('idle'), 2000);
    }
  };

  const handleBackToDashboard = async () => {
    if (currentResumeId) {
      await saveCurrentResume();
    }
    onBack();
  };

  // Default to Edit view on mobile/tablet (< 1024px) so users can edit fields immediately; desktop shows both side-by-side
  const [showPreview, setShowPreview] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Feature Hub & Readiness Modals State (for ATS score and detailed diagnostics)
  const [featureModalOpen, setFeatureModalOpen] = useState(false);
  const [activeFeatureTab, setActiveFeatureTab] = useState<FeatureModalTab>('ats_diagnostic');
  const [showReadinessModal, setShowReadinessModal] = useState(false);

  const handleOpenFeature = (tab: FeatureModalTab) => {
    setActiveFeatureTab(tab);
    setFeatureModalOpen(true);
  };

  const handleApplyContentAssistant = (newText: string, sectionType: string, entryIndex = 0) => {
    if (sectionType === 'summary') {
      setResumeData({ summary: newText, aboutMe: newText });
    } else if (sectionType === 'experience' && resumeData.experiences && resumeData.experiences.length > entryIndex) {
      const updatedExp = [...resumeData.experiences];
      updatedExp[entryIndex] = {
        ...updatedExp[entryIndex],
        description: newText,
      };
      setResumeData({ experiences: updatedExp });
    } else if (sectionType === 'project' && resumeData.projects && resumeData.projects.length > entryIndex) {
      const updatedProj = [...resumeData.projects];
      updatedProj[entryIndex] = {
        ...updatedProj[entryIndex],
        description: newText,
      };
      setResumeData({ projects: updatedProj });
    } else if (sectionType === 'skills') {
      const parsedSkills = newText
        .split(/[,|\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      setResumeData({ skills: parsedSkills, technologies: parsedSkills });
    } else {
      setResumeData({ summary: newText, aboutMe: newText });
    }
  };

  const handleApplyKeyword = (keyword: string, section: string) => {
    const clean = keyword.trim();
    if (!clean) return;
    if (section.toLowerCase() === 'summary') {
      const existingSummary = (resumeData.summary || '').trim();
      if (!existingSummary.toLowerCase().includes(clean.toLowerCase())) {
        setResumeData({
          summary: existingSummary ? `${existingSummary} Experienced with ${clean}.` : `Experienced with ${clean}.`,
        });
      }
      return;
    }

    const existingSkills = Array.isArray(resumeData.skills) ? resumeData.skills : [];
    const existingTech = Array.isArray(resumeData.technologies) ? resumeData.technologies : [];
    const existsInSkills = existingSkills.some((s) => s.toLowerCase() === clean.toLowerCase());
    const existsInTech = existingTech.some((s) => s.toLowerCase() === clean.toLowerCase());

    setResumeData({
      skills: existsInSkills ? existingSkills : [...existingSkills, clean],
      technologies: existsInTech ? existingTech : [...existingTech, clean],
    });
  };

  const handleApplyImportedData = (imported: Partial<typeof resumeData>) => {
    setResumeData(imported);
  };

  const handleSelectVersion = (version: ResumeVersion) => {
    setResumeData(version.resumeData);
    setSelectedTemplate(version.selectedTemplate);
    setCurrentResumeTitle(version.name);
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    setShowExportMenu(false);
    const safeName = (resumeData.fullName || 'resume').trim().replace(/\s+/g, '_');
    await exportToPDF(resumeData, `${safeName}_resume`, selectedTemplate);
    setIsExporting(false);
  };

  const handleExportDOCX = async () => {
    setIsExporting(true);
    setShowExportMenu(false);
    const safeName = (resumeData.fullName || 'resume').trim().replace(/\s+/g, '_');
    await exportToDOCX(resumeData, `${safeName}_resume`);
    setIsExporting(false);
  };

  if (isLoadingResume) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-[#111111] text-white' : 'bg-slate-50 text-slate-900'}`}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          <p className="text-sm font-medium text-slate-600 dark:text-neutral-300">Loading resume editor...</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-[#111111] text-white' : 'bg-slate-50 text-slate-900'}`}>
        <div className={`max-w-md w-full rounded-2xl border p-6 text-center space-y-4 ${isDark ? 'bg-[#171717] border-neutral-800' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="w-11 h-11 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold">Resume Not Found</h1>
            <p className="text-sm text-slate-600 dark:text-neutral-400">
              This resume may have been deleted or belongs to a different account.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => navigate('/resumes')} className="cursor-pointer">
              My Resumes
            </Button>
            <Button type="button" onClick={onBack} className="bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer">
              Back to Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`min-h-screen transition-colors duration-200 bg-transparent ${isDark ? 'text-white' : 'text-slate-900'}`}
    >
      {/* Primary Header */}
      <header className={`sticky top-0 z-40 no-print backdrop-blur-xl border-b transition-colors duration-200 ${isDark ? 'bg-[#111111]/90 border-white/[0.09] shadow-black/40' : 'bg-white/90 border-black/[0.08]'} shadow-sm`}>
        <div className="px-4 py-2.5 flex items-center justify-between gap-3">
          {/* Left */}
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToDashboard}
              aria-label="Back to Home"
              className={`rounded-xl transition-colors shrink-0 ${isDark ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-indigo-50 hover:text-indigo-600'}`}
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              <span className="hidden sm:inline">Home</span>
            </Button>
            <div className="flex items-center gap-2 min-w-0">
              <BrandWordmark
                size="md"
                className="hidden sm:inline-block shrink-0"
                onClick={handleBackToDashboard}
                ariaLabel="Resume Craft Dashboard"
              />
              {/* Editable Resume Title (Visible on tablet & desktop, clean and minimal) */}
              <input
                type="text"
                value={currentResumeTitle}
                onChange={(e) => setCurrentResumeTitle(e.target.value)}
                placeholder="Resume Title"
                aria-label="Editable resume name"
                className={`max-w-[130px] sm:max-w-[200px] md:max-w-[260px] px-2.5 py-1 text-xs font-semibold rounded-lg border bg-transparent truncate focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors ${
                  isDark ? 'border-neutral-800 text-neutral-200 hover:border-neutral-700' : 'border-slate-200 text-slate-800 hover:border-slate-300'
                }`}
              />
            </div>
          </div>

          {/* Right Primary Actions: Save, ATS Score, and Export */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Explicit Save Button with live status */}
            <Button
              type="button"
              id="editor-save-btn"
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={handleManualSave}
              className={`flex items-center gap-1.5 rounded-xl font-semibold text-xs px-3 py-1.5 transition-all shadow-2xs cursor-pointer ${
                saveFeedback === 'saved'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : isDark
                  ? 'border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 hover:text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : saveFeedback === 'saved' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span className="hidden xs:inline sm:inline">
                {isSaving ? 'Saving...' : saveFeedback === 'saved' ? 'Saved' : 'Save'}
              </span>
            </Button>

            {/* ATS Score Button (Analyzes current resume and opens detailed score & improvement suggestions) */}
            <Button
              type="button"
              id="editor-ats-score-btn"
              variant="outline"
              size="sm"
              onClick={() => handleOpenFeature('ats_diagnostic')}
              className={`flex items-center gap-1.5 rounded-xl font-semibold text-xs px-3 py-1.5 transition-all shadow-2xs cursor-pointer ${
                isDark
                  ? 'border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 hover:text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300" />
              <span className="hidden sm:inline">ATS Score</span>
              <span className="sm:hidden">ATS</span>
            </Button>

            {/* Export Button & Menu */}
            <div className="relative">
              <Button
                type="button"
                id="editor-export-btn"
                onClick={() => setShowExportMenu(!showExportMenu)}
                size="sm"
                disabled={isExporting}
                className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all rounded-xl font-semibold text-xs px-3 py-1.5 flex items-center gap-1.5 cursor-pointer"
              >
                {isExporting ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                    <Download className="w-3.5 h-3.5" />
                  </motion.div>
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Export</span>
              </Button>

              <AnimatePresence>
                {showExportMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute right-0 top-full mt-2 w-48 rounded-2xl shadow-2xl border overflow-hidden z-50 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                  >
                    <button
                      type="button"
                      id="editor-download-pdf-btn"
                      onClick={handleExportPDF}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${isDark ? 'text-gray-200 hover:bg-gray-700' : 'text-gray-700 hover:bg-indigo-50'}`}
                    >
                      <FileText className="w-4 h-4 text-red-500" />
                      Download PDF
                    </button>
                    <div className={`h-px mx-4 ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`} />
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        window.print();
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${isDark ? 'text-gray-200 hover:bg-gray-700' : 'text-gray-700 hover:bg-emerald-50'}`}
                    >
                      <Printer className="w-4 h-4 text-emerald-500" />
                      Print / Vector PDF
                    </button>
                    <div className={`h-px mx-4 ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`} />
                    <button
                      type="button"
                      onClick={handleExportDOCX}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${isDark ? 'text-gray-200 hover:bg-gray-700' : 'text-gray-700 hover:bg-blue-50'}`}
                    >
                      <FileDown className="w-4 h-4 text-blue-500" />
                      Export as DOCX
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mobile Tab Switcher (Edit vs Preview) for responsive ergonomics */}
        <div className={`lg:hidden flex border-t ${isDark ? 'border-neutral-800' : 'border-slate-200'}`}>
          <button
            type="button"
            id="editor-mobile-edit-tab"
            onClick={() => setShowPreview(false)}
            className={`flex-1 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              !showPreview
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/20'
                : isDark ? 'text-neutral-400' : 'text-neutral-500'
            }`}
          >
            Edit
          </button>
          <button
            type="button"
            id="editor-mobile-preview-tab"
            onClick={() => setShowPreview(true)}
            className={`flex-1 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              showPreview
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/20'
                : isDark ? 'text-neutral-400' : 'text-neutral-500'
            }`}
          >
            Preview
          </button>
        </div>
      </header>

      {/* Click outside to close export menu */}
      {showExportMenu && (
        <div className="fixed inset-0 z-30" onClick={() => setShowExportMenu(false)} />
      )}

      {/* Editor Layout: Responsive flex height that fills viewport cleanly */}
      <div className="flex flex-col lg:flex-row h-[calc(100dvh-88px)] lg:h-[calc(100dvh-54px)] overflow-hidden">
        {/* Form Sidebar */}
        <motion.div
          className={`
            ${showPreview ? 'hidden lg:flex' : 'flex'}
            lg:w-[460px] xl:w-[520px] overflow-y-auto no-print flex-col
            ${isDark ? 'bg-[#171717] border-white/[0.09]' : 'bg-white border-black/[0.08]'} border-r
          `}
          initial={false}
        >
          {/* Form Area - Focused purely on editing without ATS distraction */}
          <div className="flex-1 overflow-y-auto">
            <ResumeForm />
          </div>
        </motion.div>

        {/* Preview Area */}
        <div className={`
          ${showPreview ? 'flex' : 'hidden lg:flex'}
          flex-1 overflow-y-auto flex-col min-w-0
          ${isDark ? 'bg-[#111111]' : 'bg-slate-50/50'}
        `}>
          <div className={`px-4 py-2.5 flex items-center justify-between border-b no-print ${isDark ? 'bg-[#171717] border-white/[0.09]' : 'bg-white border-black/[0.08]'}`}>
            <span className={`text-xs font-semibold ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Live Preview & Real-Time Render</span>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Reactive Engine Active</span>
            </div>
          </div>
          <div className="flex-1 p-2 sm:p-4 lg:p-8 overflow-x-auto overflow-y-auto w-full flex flex-col items-center">
            <div className="w-full max-w-[850px] min-w-0">
              <GlowingShadow
                variant="subtle"
                interactive={false}
                rounded="rounded-lg"
                className="w-full mx-auto"
              >
                <div id="resume-preview-wrapper" className="w-full overflow-x-auto">
                  <ResumePreview />
                </div>
              </GlowingShadow>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Hub Modal */}
      <AnimatePresence>
        {featureModalOpen && (
          <FeatureHubModal
            isOpen={featureModalOpen}
            onClose={() => setFeatureModalOpen(false)}
            currentTab={activeFeatureTab}
            onTabChange={setActiveFeatureTab}
            resumeData={resumeData}
            currentResumeId={currentResumeId || 'default_resume'}
            currentResumeTitle={currentResumeTitle}
            currentTemplate={selectedTemplate}
            atsScore={atsScore ?? 0}
            onApplyContentAssistant={handleApplyContentAssistant}
            onApplyKeyword={handleApplyKeyword}
            onApplyImportedData={handleApplyImportedData}
            onSelectVersion={handleSelectVersion}
            onOpenReadinessModal={() => setShowReadinessModal(true)}
          />
        )}
      </AnimatePresence>

      {/* Feature 10: Resume Readiness / Pre-Flight Review Modal */}
      <AnimatePresence>
        {showReadinessModal && (
          <ResumeReadinessModal
            isOpen={showReadinessModal}
            onClose={() => setShowReadinessModal(false)}
            resumeData={resumeData}
            onEditResume={() => setShowPreview(false)}
            onImproveResume={() => handleOpenFeature('content_assistant')}
            onPreviewResume={() => setShowPreview(true)}
            onDownloadPDF={handleExportPDF}
          />
        )}
      </AnimatePresence>

      {/* Feature 8: Template Live Preview & Instant Switcher */}
      <AnimatePresence>
        {showTemplateSelector && (
          <TemplateSelector onClose={() => setShowTemplateSelector(false)} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
