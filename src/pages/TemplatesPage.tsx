import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Plus } from "lucide-react";
import {
  TEMPLATES,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
  TemplateDefinition,
} from "@/components/templates/registry";
import { TemplateMiniPreview } from "@/components/features/TemplateMiniPreview";
import { TemplatePreviewModal } from "@/components/features/TemplatePreviewModal";
import CreateResumeModal from "@/components/features/CreateResumeModal";
import AuthenticatedNavbar from "@/components/layout/AuthenticatedNavbar";
import { useResumeStore } from "@/stores/resumeStore";
import { useAuth } from "@/hooks/useAuth";
import { TemplateType } from "@/types/resume";

export default function TemplatesPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const { createNewResume, resumeData } = useResumeStore();

  const [activeCategory, setActiveCategory] = useState<TemplateCategory>("All");
  const [previewingTemplate, setPreviewingTemplate] =
    useState<TemplateDefinition | null>(null);
  const [modalTemplate, setModalTemplate] = useState<TemplateType | undefined>(
    undefined
  );
  const [showCreateModal, setShowCreateModal] = useState(false);

  const filteredTemplates =
    activeCategory === "All"
      ? TEMPLATES
      : TEMPLATES.filter((tpl) => tpl.category === activeCategory);

  const handleUseTemplate = (templateId: TemplateType) => {
    setPreviewingTemplate(null);
    setModalTemplate(templateId);
    setShowCreateModal(true);
  };

  const handleCreateResume = async (title: string, template: TemplateType) => {
    const created = await createNewResume(title, template);
    if (created) {
      setShowCreateModal(false);
      await refreshUser();
      navigate(`/editor/${created._id}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#111111] text-slate-900 dark:text-white">
      <AuthenticatedNavbar
        onCreateResume={() => {
          setModalTemplate(undefined);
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
              Choose an ATS-friendly layout designed for your target role and start customizing.
            </p>
          </div>
          <p className="text-sm text-slate-500 dark:text-neutral-400 tabular-nums shrink-0">
            Showing {filteredTemplates.length} of {TEMPLATES.length} templates
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-neutral-800">
          {TEMPLATE_CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`px-3.5 py-2 min-h-[40px] rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

        {/* Templates Grid */}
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

                <div className="grid grid-cols-2 gap-2 pt-1">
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
              </div>
            </article>
          ))}
        </div>
      </main>

      <TemplatePreviewModal
        template={previewingTemplate}
        isOpen={!!previewingTemplate}
        onClose={() => setPreviewingTemplate(null)}
        onSelect={(templateId) => handleUseTemplate(templateId as TemplateType)}
        resumeData={resumeData}
      />

      <CreateResumeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        initialTemplate={modalTemplate}
        onCreate={handleCreateResume}
      />
    </div>
  );
}
