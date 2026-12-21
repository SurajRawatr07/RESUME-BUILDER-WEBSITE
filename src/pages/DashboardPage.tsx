import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Plus,
  FileText,
  ArrowRight,
  Loader2,
  LayoutTemplate,
  PenTool,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useResumeStore } from "@/stores/resumeStore";
import { ApiResume } from "@/lib/api";
import { TemplateType } from "@/types/resume";
import { CustomDocument } from "@/types/customDesigner";
import { TEMPLATES } from "@/components/templates/registry";
import AuthenticatedNavbar from "@/components/layout/AuthenticatedNavbar";
import ResumeCard from "@/components/features/ResumeCard";
import CreateResumeModal, { CreationMode } from "@/components/features/CreateResumeModal";

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return "No edits yet";
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "Recently";
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recently";
  }
}

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const {
    savedResumes,
    isLoadingResumes,
    fetchUserResumes,
    selectResumeToEdit,
    createNewResume,
    createCustomResume,
    renameResume,
    duplicateResume,
    deleteResume,
  } = useResumeStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createModalMode, setCreateModalMode] = useState<CreationMode>("professional");

  useEffect(() => {
    fetchUserResumes();
  }, [fetchUserResumes]);

  const openCreateModal = (mode: CreationMode = "professional") => {
    setCreateModalMode(mode);
    setShowCreateModal(true);
  };

  const handleOpenEditor = (resume: ApiResume) => {
    if (resume.editorMode === "custom") {
      navigate(`/designer/${resume._id}`);
      return;
    }
    selectResumeToEdit(resume);
    navigate(`/editor/${resume._id}`);
  };

  const handleCreateResume = async (title: string, template: TemplateType) => {
    const created = await createNewResume(title, template);
    if (created) {
      setShowCreateModal(false);
      await refreshUser();
      navigate(`/editor/${created._id}`);
    }
  };

  const handleCreateCustomResume = async (title: string, customDocument: CustomDocument) => {
    const created = await createCustomResume(title, customDocument);
    if (created) {
      setShowCreateModal(false);
      await refreshUser();
      navigate(`/designer/${created._id}`);
    }
  };

  const handleRename = async (id: string, newTitle: string) => {
    const ok = await renameResume(id, newTitle);
    if (ok) {
      await refreshUser();
    }
    return ok;
  };

  const handleDuplicate = async (id: string) => {
    await duplicateResume(id);
    await refreshUser();
  };

  const handleDelete = async (id: string) => {
    await deleteResume(id);
    await refreshUser();
  };

  const recentResumes = savedResumes.slice(0, 6);
  const lastUpdatedDate = savedResumes[0]?.updatedAt;

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#111111] text-slate-900 dark:text-white">
      <AuthenticatedNavbar onCreateResume={() => openCreateModal("professional")} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Welcome Header */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back, {user?.name || "there"}!
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-neutral-400 mt-1.5">
              Manage your resumes and build your next career opportunity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/templates"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#171717] text-slate-800 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 text-sm font-semibold transition-colors"
            >
              <LayoutTemplate className="w-4 h-4" />
              <span>Browse Templates</span>
            </Link>

            <button
              type="button"
              id="dashboard-custom-designer-btn"
              onClick={() => openCreateModal("custom")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-950/70 text-sm font-semibold transition-colors cursor-pointer"
            >
              <PenTool className="w-4 h-4" />
              <span>Custom Designer</span>
            </button>

            <button
              type="button"
              id="dashboard-create-resume-btn"
              onClick={() => openCreateModal("professional")}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Resume</span>
            </button>
          </div>
        </section>

        {/* Compact Workspace Summary Strip */}
        <section
          aria-label="Resume workspace summary"
          className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-neutral-800 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717]"
        >
          <div className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Total Resumes
            </p>
            <p
              id="dashboard-total-resumes"
              className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums"
            >
              {savedResumes.length}
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Last Updated
            </p>
            <p className="text-lg font-semibold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
              {formatShortDate(lastUpdatedDate)}
            </p>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Templates Library
              </p>
              <p className="text-lg font-semibold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {TEMPLATES.length} ATS-Ready Formats
              </p>
            </div>
            <Link
              to="/templates"
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
            >
              Explore
            </Link>
          </div>
        </section>

        {/* Recently Edited Resumes or Empty State */}
        <section aria-labelledby="recent-resumes-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="recent-resumes-heading"
                className="text-xl font-bold text-slate-900 dark:text-white"
              >
                Recently Edited Resumes
              </h2>
              <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5">
                Pick up where you left off or organize your tailored versions.
              </p>
            </div>

            {savedResumes.length > 0 && (
              <Link
                to="/resumes"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {isLoadingResumes ? (
            <div className="py-16 flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] text-slate-500 dark:text-neutral-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
              <p className="text-sm">Loading your resumes...</p>
            </div>
          ) : savedResumes.length === 0 ? (
            <div
              id="dashboard-empty-state"
              className="py-14 px-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#171717] space-y-4"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-200 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  You haven&apos;t created a resume yet
                </h3>
                <p className="text-sm text-slate-600 dark:text-neutral-400">
                  Start with an ATS-friendly template tailored to your role. Your progress saves automatically as you edit.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  id="create-first-resume-btn"
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Your First Resume</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentResumes.map((resume) => (
                <ResumeCard
                  key={resume._id}
                  resume={resume}
                  onEdit={handleOpenEditor}
                  onRename={handleRename}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <CreateResumeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        initialMode={createModalMode}
        onCreate={handleCreateResume}
        onCreateCustom={handleCreateCustomResume}
      />
    </div>
  );
}
