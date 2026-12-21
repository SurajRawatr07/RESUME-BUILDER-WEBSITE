import React, { useState, useEffect } from "react";
import { X, Check, Loader2, ArrowRight } from "lucide-react";
import { TEMPLATES } from "@/components/templates/registry";
import { TemplateMiniPreview } from "@/components/features/TemplateMiniPreview";
import { TemplateType } from "@/types/resume";
import { userPreferencesStorage } from "@/lib/storage";

interface CreateResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTemplate?: TemplateType;
  onCreate: (title: string, template: TemplateType) => Promise<void>;
}

export default function CreateResumeModal({
  isOpen,
  onClose,
  initialTemplate,
  onCreate,
}: CreateResumeModalProps) {
  const defaultTemplate: TemplateType =
    initialTemplate || userPreferencesStorage.getLastSelectedTemplate() || "frontend";

  const [title, setTitle] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>(defaultTemplate);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedTemplate(
        initialTemplate || userPreferencesStorage.getLastSelectedTemplate() || "frontend"
      );
      setTitle("");
    }
  }, [isOpen, initialTemplate]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const chosenTemplateDef = TEMPLATES.find((t) => t.id === selectedTemplate);
      const finalTitle =
        title.trim() || `${chosenTemplateDef?.name || "Professional"} Resume`;
      userPreferencesStorage.setLastSelectedTemplate(selectedTemplate);
      await onCreate(finalTitle, selectedTemplate);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-resume-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#171717] border border-slate-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-4">
          <div>
            <h2
              id="create-resume-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Create New Resume
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 mt-0.5">
              Give your resume a name and choose a role-focused template.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
            {/* Resume Title */}
            <div>
              <label
                htmlFor="new-resume-title-input"
                className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
              >
                Resume Title
              </label>
              <input
                id="new-resume-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Senior Frontend Engineer — 2026"
                autoFocus
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
              />
            </div>

            {/* Template Grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-700 dark:text-neutral-200">
                  Select Template
                </span>
                <span className="text-xs text-slate-500 dark:text-neutral-400 tabular-nums">
                  {TEMPLATES.length} templates available
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {TEMPLATES.map((tpl) => {
                  const isSelected = selectedTemplate === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedTemplate(tpl.id)}
                      className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                        isSelected
                          ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-950/20"
                          : "border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900/60"
                      }`}
                    >
                      <div className="relative mb-2">
                        <TemplateMiniPreview template={tpl} />
                        {isSelected && (
                          <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {tpl.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                        {tpl.category}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 sm:px-6 py-4 border-t border-slate-200 dark:border-neutral-800 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 bg-slate-50/70 dark:bg-neutral-900/50">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-300 dark:border-neutral-700 text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="confirm-create-resume-btn"
              disabled={isSubmitting}
              className="px-5 py-2.5 min-h-[42px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <span>Create &amp; Open Editor</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
