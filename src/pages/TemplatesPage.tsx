import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  Plus,
  PenTool,
  Copy,
  Trash2,
  Pencil,
  Check,
  X,
  AlertTriangle,
  Bookmark,
  ArrowRight,
} from "lucide-react";
import {
  TEMPLATES,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
  TemplateDefinition,
} from "@/components/templates/registry";
import { TemplateMiniPreview } from "@/components/features/TemplateMiniPreview";
import { TemplatePreviewModal } from "@/components/features/TemplatePreviewModal";
import CreateResumeModal, { CreationMode } from "@/components/features/CreateResumeModal";
import AuthenticatedNavbar from "@/components/layout/AuthenticatedNavbar";
import CustomDocumentMiniPreview from "@/components/designer/CustomDocumentMiniPreview";
import ExportPreviewModal from "@/components/designer/ExportPreviewModal";
import { useResumeStore } from "@/stores/resumeStore";
import { useAuth } from "@/hooks/useAuth";
import { TemplateType } from "@/types/resume";
import { CustomDocument, SavedCustomTemplate } from "@/types/customDesigner";
import { customTemplateStorage } from "@/lib/customDesignerStorage";
import {
  cloneDocumentForNewResume,
  createCustomDocumentFromTemplate,
} from "@/lib/customDesignerTemplates";
import { exportCustomDocumentToPDF } from "@/lib/customPdfExport";

type LibraryTab = "professional" | "custom";

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return "Recently";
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

export default function TemplatesPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { createNewResume, createCustomResume, resumeData } = useResumeStore();

  const [libraryTab, setLibraryTab] = useState<LibraryTab>("professional");
  const [activeCategory, setActiveCategory] = useState<TemplateCategory>("All");
  const [previewingTemplate, setPreviewingTemplate] =
    useState<TemplateDefinition | null>(null);
  const [modalTemplate, setModalTemplate] = useState<TemplateType | undefined>(
    undefined
  );
  const [modalMode, setModalMode] = useState<CreationMode>("professional");
  const [showCreateModal, setShowCreateModal] = useState(false);

  // My Custom Templates state
  const [customTemplates, setCustomTemplates] = useState<SavedCustomTemplate[]>([]);
  const [previewingCustomTemplate, setPreviewingCustomTemplate] =
    useState<SavedCustomTemplate | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [deletingTemplate, setDeletingTemplate] = useState<SavedCustomTemplate | null>(null);

  const userId = user?.id || "local";

  const loadCustomTemplates = useCallback(() => {
    setCustomTemplates(customTemplateStorage.getAll(userId));
  }, [userId]);

  useEffect(() => {
    loadCustomTemplates();
  }, [loadCustomTemplates]);

  const filteredTemplates =
    activeCategory === "All"
      ? TEMPLATES
      : TEMPLATES.filter((tpl) => tpl.category === activeCategory);

  const handleUseTemplate = (templateId: TemplateType) => {
    setPreviewingTemplate(null);
    setModalTemplate(templateId);
    setModalMode("professional");
    setShowCreateModal(true);
  };

  const handleCustomizeExistingInDesigner = async (template: TemplateDefinition) => {
    const doc = createCustomDocumentFromTemplate(
      template.id,
      `${template.name} Custom`,
      user
    );
    const created = await createCustomResume(`${template.name} Custom`, doc);
    if (created) {
      await refreshUser();
      navigate(`/designer/${created._id}`);
    }
  };

  const handleCreateResume = async (title: string, template: TemplateType) => {
    const created = await createNewResume(title, template);
    if (!created) {
      throw new Error("Could not create your resume. Please refresh or sign in again.");
    }
    setShowCreateModal(false);
    await refreshUser();
    navigate(`/editor/${created._id}`);
  };

  const handleCreateCustomResume = async (title: string, customDocument: CustomDocument) => {
    const created = await createCustomResume(title, customDocument);
    if (!created) {
      throw new Error("Could not create your custom resume. Please refresh or sign in again.");
    }
    setShowCreateModal(false);
    await refreshUser();
    navigate(`/designer/${created._id}`);
  };

  const handleUseSavedCustomTemplate = async (tpl: SavedCustomTemplate) => {
    const newTitle = `${tpl.name} Resume`;
    const clonedDoc = cloneDocumentForNewResume(tpl.document, newTitle);
    const created = await createCustomResume(newTitle, clonedDoc);
    if (created) {
      await refreshUser();
      navigate(`/designer/${created._id}`);
    }
  };

  const handleSaveRename = (e: React.FormEvent, templateId: string) => {
    e.preventDefault();
    const clean = renameDraft.trim();
    if (clean) {
      setCustomTemplates(customTemplateStorage.renameTemplate(userId, templateId, clean));
    }
    setRenamingId(null);
  };

  const handleDuplicateCustomTemplate = (templateId: string) => {
    customTemplateStorage.duplicateTemplate(userId, templateId);
    loadCustomTemplates();
  };

  const handleConfirmDeleteCustomTemplate = () => {
    if (!deletingTemplate) return;
    setCustomTemplates(customTemplateStorage.deleteTemplate(userId, deletingTemplate.id));
    setDeletingTemplate(null);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#111111] text-slate-900 dark:text-white">
      <AuthenticatedNavbar
        onCreateResume={() => {
          setModalTemplate(undefined);
          setModalMode("professional");
          setShowCreateModal(true);
        }}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Resume Templates
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-neutral-400 mt-1">
              Choose an ATS-friendly layout or build and reuse your own custom resume designs.
            </p>
          </div>

          <button
            type="button"
            id="templates-design-custom-btn"
            onClick={() => {
              setModalTemplate(undefined);
              setModalMode("custom");
              setShowCreateModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
          >
            <PenTool className="w-4 h-4" />
            <span>Design Custom Template</span>
          </button>
        </div>

        {/* Primary Library Tabs: Professional Templates vs My Custom Templates */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-neutral-800 pb-3">
          <div className="flex items-center gap-2" role="tablist" aria-label="Template libraries">
            <button
              type="button"
              role="tab"
              id="templates-tab-professional"
              aria-selected={libraryTab === "professional"}
              onClick={() => setLibraryTab("professional")}
              className={`px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                libraryTab === "professional"
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                  : "text-slate-600 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-neutral-800"
              }`}
            >
              Professional Templates ({TEMPLATES.length})
            </button>

            <button
              type="button"
              role="tab"
              id="templates-tab-custom"
              aria-selected={libraryTab === "custom"}
              onClick={() => {
                loadCustomTemplates();
                setLibraryTab("custom");
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                libraryTab === "custom"
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                  : "text-slate-600 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-neutral-800"
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>My Custom Templates ({customTemplates.length})</span>
            </button>
          </div>

          {libraryTab === "professional" && (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 tabular-nums">
              Showing {filteredTemplates.length} of {TEMPLATES.length} templates
            </p>
          )}
        </div>

        {libraryTab === "professional" ? (
          <>
            {/* Category Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {TEMPLATE_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`px-3.5 py-2 min-h-[38px] rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 text-white font-semibold"
                        : "text-slate-600 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-neutral-800 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Professional Templates Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTemplates.map((template) => (
                <article
                  key={template.id}
                  className="flex flex-col rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] overflow-hidden hover:border-slate-300 dark:hover:border-neutral-700 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewingTemplate(template)}
                    aria-label={`Preview ${template.name} template`}
                    className="p-4 bg-slate-50 dark:bg-[#121212] border-b border-slate-200 dark:border-neutral-800 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                  >
                    <div className="w-full max-w-[190px] shadow-xs hover:shadow-md transition-shadow">
                      <TemplateMiniPreview template={template} />
                    </div>
                  </button>

                  <div className="p-4 flex flex-col flex-1 justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {template.name}
                      </h2>
                      <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-0.5">
                        {template.role}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-neutral-400 mt-2 line-clamp-2">
                        {template.description}
                      </p>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewingTemplate(template)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-neutral-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4 shrink-0" />
                          <span>Preview</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUseTemplate(template.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4 shrink-0" />
                          <span>Use Template</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCustomizeExistingInDesigner(template)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-neutral-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100/70 dark:hover:bg-neutral-800/70 transition-colors cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>Customize in Custom Designer</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          /* My Custom Templates Library */
          <div>
            {customTemplates.length === 0 ? (
              <div
                id="my-custom-templates-empty"
                className="py-14 px-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#171717] space-y-4"
              >
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-200 flex items-center justify-center mx-auto">
                  <PenTool className="w-6 h-6" />
                </div>
                <div className="max-w-md mx-auto space-y-1.5">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    No saved custom templates yet
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-neutral-400">
                    Design a custom resume layout with your own sections, tables, and typography, then click &ldquo;Save as Template&rdquo; in the designer to reuse it anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setModalTemplate(undefined);
                    setModalMode("custom");
                    setShowCreateModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <PenTool className="w-4 h-4" />
                  <span>Open Custom Resume Designer</span>
                </button>
              </div>
            ) : (
              <div
                id="my-custom-templates-grid"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {customTemplates.map((tpl) => (
                  <article
                    key={tpl.id}
                    className="flex flex-col rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] overflow-hidden hover:border-slate-300 dark:hover:border-neutral-700 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewingCustomTemplate(tpl)}
                      aria-label={`Preview ${tpl.name}`}
                      className="p-4 bg-slate-50 dark:bg-[#121212] border-b border-slate-200 dark:border-neutral-800 flex items-center justify-center cursor-pointer"
                    >
                      <div className="w-full max-w-[190px] shadow-xs hover:shadow-md transition-shadow">
                        <CustomDocumentMiniPreview
                          document={tpl.document}
                          tagLabel="Custom Template"
                        />
                      </div>
                    </button>

                    <div className="p-4 flex flex-col flex-1 justify-between gap-4">
                      <div className="min-w-0">
                        {renamingId === tpl.id ? (
                          <form
                            onSubmit={(e) => handleSaveRename(e, tpl.id)}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              aria-label="Rename custom template"
                              autoFocus
                              className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-semibold rounded-lg border border-indigo-500 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Save template name"
                              className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              aria-label="Cancel rename"
                              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </form>
                        ) : (
                          <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                            {tpl.name}
                          </h2>
                        )}

                        {tpl.description && (
                          <p className="text-xs text-slate-600 dark:text-neutral-400 mt-1 line-clamp-2">
                            {tpl.description}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1.5 tabular-nums">
                          Saved {formatShortDate(tpl.updatedAt)} &middot;{" "}
                          {tpl.document.pages.length}{" "}
                          {tpl.document.pages.length === 1 ? "page" : "pages"}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => handleUseSavedCustomTemplate(tpl)}
                          className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <span>Use Template</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>

                        <div className="grid grid-cols-4 gap-1 pt-1 border-t border-slate-100 dark:border-neutral-800">
                          <button
                            type="button"
                            onClick={() => setPreviewingCustomTemplate(tpl)}
                            className="flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                            title="Preview Template"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(tpl.id);
                              setRenameDraft(tpl.name);
                            }}
                            className="flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                            title="Rename Template"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateCustomTemplate(tpl.id)}
                            className="flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                            title="Duplicate Template"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTemplate(tpl)}
                            className="flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            title="Delete Template"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Professional Template Preview */}
      <TemplatePreviewModal
        template={previewingTemplate}
        isOpen={!!previewingTemplate}
        onClose={() => setPreviewingTemplate(null)}
        onSelect={(templateId) => handleUseTemplate(templateId as TemplateType)}
        resumeData={resumeData}
      />

      {/* Saved Custom Template Preview */}
      {previewingCustomTemplate && (
        <ExportPreviewModal
          isOpen={!!previewingCustomTemplate}
          document={previewingCustomTemplate.document}
          onClose={() => setPreviewingCustomTemplate(null)}
          onDownloadPDF={() => exportCustomDocumentToPDF(previewingCustomTemplate.document)}
          onPrint={() => window.print()}
        />
      )}

      {/* Delete Saved Custom Template Confirmation Modal */}
      {deletingTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeletingTemplate(null)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white dark:bg-[#171717] border border-slate-200 dark:border-neutral-800 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Delete &ldquo;{deletingTemplate.name}&rdquo;?
                </h3>
                <p className="text-sm text-slate-600 dark:text-neutral-400 mt-1">
                  This removes this template from My Custom Templates. Resumes already created from it will not be affected.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTemplate(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCustomTemplate}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                Delete Template
              </button>
            </div>
          </div>
        </div>
      )}

      <CreateResumeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        initialTemplate={modalTemplate}
        initialMode={modalMode}
        onCreate={handleCreateResume}
        onCreateCustom={handleCreateCustomResume}
      />
    </div>
  );
}
