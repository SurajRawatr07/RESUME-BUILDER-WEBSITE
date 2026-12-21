import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, FileText, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useResumeStore } from "@/stores/resumeStore";
import { ApiResume } from "@/lib/api";
import { TemplateType } from "@/types/resume";
import { CustomDocument } from "@/types/customDesigner";
import { getTemplateById } from "@/components/templates/registry";
import AuthenticatedNavbar from "@/components/layout/AuthenticatedNavbar";
import ResumeCard from "@/components/features/ResumeCard";
import CreateResumeModal from "@/components/features/CreateResumeModal";

type SortOption = "updated_desc" | "title_asc" | "updated_asc";

export default function MyResumesPage() {
  const { refreshUser } = useAuth();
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

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("updated_desc");
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchUserResumes();
  }, [fetchUserResumes]);

  const filteredResumes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = savedResumes.filter((resume) => {
      if (!query) return true;
      const tpl = getTemplateById(resume.selectedTemplate);
      const isCustom = resume.editorMode === "custom";
      return (
        resume.title.toLowerCase().includes(query) ||
        (isCustom && "custom design".includes(query)) ||
        tpl.name.toLowerCase().includes(query) ||
        tpl.category.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "title_asc") {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === "updated_asc") {
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [savedResumes, searchQuery, sortBy]);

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
    if (ok) await refreshUser();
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

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#111111] text-slate-900 dark:text-white">
      <AuthenticatedNavbar onCreateResume={() => setShowCreateModal(true)} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              My Resumes
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-neutral-400 mt-1 tabular-nums">
              {savedResumes.length === 1
                ? "1 saved resume in your workspace."
                : `${savedResumes.length} saved resumes in your workspace.`}
            </p>
          </div>

          <button
            type="button"
            id="resumes-create-btn"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Resume</span>
          </button>
        </div>

        {/* Search & Sort Controls */}
        {savedResumes.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search resumes by title or template..."
                aria-label="Search resumes"
                className="w-full pl-10 pr-4 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#171717] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
              />
            </div>

            <div className="shrink-0">
              <label htmlFor="resumes-sort-select" className="sr-only">
                Sort resumes
              </label>
              <select
                id="resumes-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full sm:w-48 px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#171717] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600 cursor-pointer"
              >
                <option value="updated_desc">Recently Updated</option>
                <option value="title_asc">Title (A–Z)</option>
                <option value="updated_asc">Oldest First</option>
              </select>
            </div>
          </div>
        )}

        {/* Resume List */}
        {isLoadingResumes ? (
          <div className="py-16 flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] text-slate-500 dark:text-neutral-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <p className="text-sm">Loading resumes...</p>
          </div>
        ) : savedResumes.length === 0 ? (
          <div className="py-14 px-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#171717] space-y-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-200 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                No saved resumes yet
              </h2>
              <p className="text-sm text-slate-600 dark:text-neutral-400">
                Create your first resume to start editing, tailoring for roles, and exporting clean PDFs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Resume</span>
            </button>
          </div>
        ) : filteredResumes.length === 0 ? (
          <div className="py-12 px-6 text-center rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] space-y-3">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              No resumes match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredResumes.map((resume) => (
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
      </main>

      <CreateResumeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateResume}
        onCreateCustom={handleCreateCustomResume}
      />
    </div>
  );
}
