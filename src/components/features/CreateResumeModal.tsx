import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Check,
  Loader2,
  ArrowRight,
  LayoutTemplate,
  PenTool,
  FilePlus2,
  Copy,
  Bookmark,
} from "lucide-react";
import { TEMPLATES } from "@/components/templates/registry";
import { TemplateMiniPreview } from "@/components/features/TemplateMiniPreview";
import CustomDocumentMiniPreview from "@/components/designer/CustomDocumentMiniPreview";
import { TemplateType } from "@/types/resume";
import { CustomDocument, SavedCustomTemplate } from "@/types/customDesigner";
import { userPreferencesStorage } from "@/lib/storage";
import { customTemplateStorage } from "@/lib/customDesignerStorage";
import {
  createBlankCustomDocument,
  createCustomDocumentFromTemplate,
  cloneDocumentForNewResume,
} from "@/lib/customDesignerTemplates";
import { useAuth } from "@/hooks/useAuth";

export type CreationMode = "professional" | "custom";
type CustomStartOption = "blank" | "existing-template" | "saved-custom";

interface CreateResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTemplate?: TemplateType;
  initialMode?: CreationMode;
  onCreate: (title: string, template: TemplateType) => Promise<void>;
  onCreateCustom?: (title: string, customDocument: CustomDocument) => Promise<void>;
}

export default function CreateResumeModal({
  isOpen,
  onClose,
  initialTemplate,
  initialMode = "professional",
  onCreate,
  onCreateCustom,
}: CreateResumeModalProps) {
  const { user } = useAuth();
  const defaultTemplate: TemplateType =
    initialTemplate || userPreferencesStorage.getLastSelectedTemplate() || "frontend";

  const [mode, setMode] = useState<CreationMode>(initialMode);
  const [title, setTitle] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>(defaultTemplate);
  const [customStartOption, setCustomStartOption] = useState<CustomStartOption>("blank");
  const [customBaseTemplate, setCustomBaseTemplate] = useState<TemplateType>(defaultTemplate);
  const [selectedSavedTemplateId, setSelectedSavedTemplateId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const savedCustomTemplates: SavedCustomTemplate[] = useMemo(() => {
    if (!isOpen) return [];
    return customTemplateStorage.getAll(user?.id || "local");
  }, [isOpen, user?.id]);

  useEffect(() => {
    if (isOpen) {
      const nextTpl =
        initialTemplate || userPreferencesStorage.getLastSelectedTemplate() || "frontend";
      setMode(initialTemplate ? "professional" : initialMode);
      setSelectedTemplate(nextTpl);
      setCustomBaseTemplate(nextTpl);
      setCustomStartOption("blank");
      setSelectedSavedTemplateId("");
      setTitle("");
      setSubmitError(null);
    }
  }, [isOpen, initialTemplate, initialMode]);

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
    setSubmitError(null);

    try {
      if (mode === "professional" || !onCreateCustom) {
        const chosenTemplateDef = TEMPLATES.find((t) => t.id === selectedTemplate);
        const finalTitle =
          title.trim() || `${chosenTemplateDef?.name || "Professional"} Resume`;
        userPreferencesStorage.setLastSelectedTemplate(selectedTemplate);
        await onCreate(finalTitle, selectedTemplate);
        return;
      }

      // Custom Template mode
      if (customStartOption === "blank") {
        const finalTitle = title.trim() || "Custom Resume";
        const doc = createBlankCustomDocument(finalTitle);
        await onCreateCustom(finalTitle, doc);
        return;
      }

      if (customStartOption === "existing-template") {
        const chosenTemplateDef = TEMPLATES.find((t) => t.id === customBaseTemplate);
        const finalTitle =
          title.trim() || `${chosenTemplateDef?.name || "Custom"} Design`;
        const doc = createCustomDocumentFromTemplate(customBaseTemplate, finalTitle, user);
        await onCreateCustom(finalTitle, doc);
        return;
      }

      // Saved Custom Template
      const savedTpl =
        savedCustomTemplates.find((t) => t.id === selectedSavedTemplateId) ||
        savedCustomTemplates[0];
      if (savedTpl) {
        const finalTitle = title.trim() || `${savedTpl.name} Resume`;
        const clonedDoc = cloneDocumentForNewResume(savedTpl.document, finalTitle);
        await onCreateCustom(finalTitle, clonedDoc);
      } else {
        const finalTitle = title.trim() || "Custom Resume";
        await onCreateCustom(finalTitle, createBlankCustomDocument(finalTitle));
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to create your resume right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-resume-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#171717] border border-slate-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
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
              Choose a ready-made professional template or design your own format from scratch.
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
            {submitError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs sm:text-sm text-red-700 dark:text-red-300"
              >
                {submitError}
              </div>
            )}
            {/* Creation Mode Switcher: Professional Templates vs Custom Template (NEW) */}
            {onCreateCustom && (
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1 rounded-xl bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800"
                role="tablist"
                aria-label="Resume creation mode"
              >
                <button
                  type="button"
                  role="tab"
                  id="mode-tab-professional"
                  aria-selected={mode === "professional"}
                  onClick={() => setMode("professional")}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-all cursor-pointer ${
                    mode === "professional"
                      ? "bg-white dark:bg-[#1e1e1e] text-slate-900 dark:text-white shadow-xs ring-1 ring-slate-200 dark:ring-neutral-700"
                      : "text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      mode === "professional"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-200/80 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300"
                    }`}
                  >
                    <LayoutTemplate className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold leading-tight">
                      Professional Templates
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                      {TEMPLATES.length} structured ATS templates
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="mode-tab-custom"
                  aria-selected={mode === "custom"}
                  onClick={() => setMode("custom")}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-all cursor-pointer ${
                    mode === "custom"
                      ? "bg-white dark:bg-[#1e1e1e] text-slate-900 dark:text-white shadow-xs ring-1 ring-slate-200 dark:ring-neutral-700"
                      : "text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      mode === "custom"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-200/80 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300"
                    }`}
                  >
                    <PenTool className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold leading-tight">
                        Custom Template
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        NEW
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                      Visual designer with tables &amp; custom sections
                    </div>
                  </div>
                </button>
              </div>
            )}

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
                placeholder={
                  mode === "custom"
                    ? "e.g., Academic CV with Qualification Table"
                    : "e.g., Senior Frontend Engineer — 2026"
                }
                autoFocus
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
              />
            </div>

            {mode === "professional" ? (
              /* Existing Professional Templates Grid */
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
            ) : (
              /* Custom Template Starting Options */
              <div className="space-y-5">
                <div>
                  <span className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-2">
                    Choose How to Start
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      id="custom-start-blank-btn"
                      onClick={() => setCustomStartOption("blank")}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        customStartOption === "blank"
                          ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-950/20"
                          : "border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-neutral-100 flex items-center justify-center">
                          <FilePlus2 className="w-5 h-5" />
                        </div>
                        {customStartOption === "blank" && (
                          <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3">
                        Start From Blank Canvas
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                        Open a clean editable A4 document. Add custom sections, tables, multi-column layouts, headings, and styling freely.
                      </p>
                    </button>

                    <button
                      type="button"
                      id="custom-start-existing-btn"
                      onClick={() => setCustomStartOption("existing-template")}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        customStartOption === "existing-template"
                          ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-950/20"
                          : "border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-neutral-100 flex items-center justify-center">
                          <Copy className="w-5 h-5" />
                        </div>
                        {customStartOption === "existing-template" && (
                          <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3">
                        Start From Existing Template
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                        Convert any existing Resume Craft template into an editable custom document without modifying the original template.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Base Template Selector when starting from existing template */}
                {customStartOption === "existing-template" && (
                  <div className="pt-1">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                        Pick a Starting Template to Convert
                      </span>
                      <span className="text-xs text-slate-500 dark:text-neutral-400">
                        Original stays untouched
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {TEMPLATES.map((tpl) => {
                        const isSelected = customBaseTemplate === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => setCustomBaseTemplate(tpl.id)}
                            className={`text-left rounded-lg border p-2 transition-all cursor-pointer ${
                              isSelected
                                ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-950/20"
                                : "border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900/60"
                            }`}
                          >
                            <div className="relative mb-1.5">
                              <TemplateMiniPreview template={tpl} />
                              {isSelected && (
                                <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5" />
                                </div>
                              )}
                            </div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {tpl.name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* My Custom Templates quick pick if user has saved templates */}
                {savedCustomTemplates.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-neutral-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-neutral-200">
                        <Bookmark className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        Or Start From My Custom Templates
                      </span>
                      <span className="text-xs text-slate-500 dark:text-neutral-400 tabular-nums">
                        {savedCustomTemplates.length} saved
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {savedCustomTemplates.map((tpl) => {
                        const isSelected =
                          customStartOption === "saved-custom" &&
                          selectedSavedTemplateId === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => {
                              setCustomStartOption("saved-custom");
                              setSelectedSavedTemplateId(tpl.id);
                            }}
                            className={`text-left rounded-lg border p-2 transition-all cursor-pointer ${
                              isSelected
                                ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-950/20"
                                : "border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900/60"
                            }`}
                          >
                            <div className="relative mb-1.5">
                              <CustomDocumentMiniPreview
                                document={tpl.document}
                                tagLabel="Saved Template"
                              />
                              {isSelected && (
                                <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5" />
                                </div>
                              )}
                            </div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {tpl.name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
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
                  <span>
                    {mode === "custom"
                      ? "Open Custom Designer"
                      : "Create & Open Editor"}
                  </span>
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
