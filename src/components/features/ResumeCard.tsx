import React, { useState } from "react";
import {
  Edit3,
  Copy,
  Trash2,
  Pencil,
  Check,
  X,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { ApiResume } from "@/lib/api";
import { getTemplateById } from "@/components/templates/registry";
import { TemplateMiniPreview } from "@/components/features/TemplateMiniPreview";
import CustomDocumentMiniPreview from "@/components/designer/CustomDocumentMiniPreview";

interface ResumeCardProps {
  resume: ApiResume;
  onEdit: (resume: ApiResume) => void;
  onRename: (id: string, newTitle: string) => Promise<boolean>;
  onDuplicate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function formatUpdatedDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "Recently";
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recently";
  }
}

export default function ResumeCard({
  resume,
  onEdit,
  onRename,
  onDuplicate,
  onDelete,
}: ResumeCardProps) {
  const isCustom = resume.editorMode === "custom" && Boolean(resume.customDocument);
  const templateDef = getTemplateById(resume.selectedTemplate);
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(resume.title);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const handleSaveRename = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = draftTitle.trim();
    if (!clean || clean === resume.title) {
      setDraftTitle(resume.title);
      setIsRenaming(false);
      return;
    }
    setIsBusy(true);
    try {
      const ok = await onRename(resume._id, clean);
      if (ok) {
        setIsRenaming(false);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleDuplicate = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await onDuplicate(resume._id);
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await onDelete(resume._id);
      setShowDeleteConfirm(false);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      <article className="group flex flex-col rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] hover:border-slate-300 dark:hover:border-neutral-700 transition-colors overflow-hidden">
        {/* Template Thumbnail Preview */}
        <button
          type="button"
          onClick={() => onEdit(resume)}
          aria-label={`Open ${resume.title} in ${isCustom ? "custom designer" : "resume editor"}`}
          className="relative w-full bg-slate-50 dark:bg-[#121212] border-b border-slate-200 dark:border-neutral-800 p-4 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
        >
          <div className="w-full max-w-[175px] shadow-xs group-hover:shadow-md transition-shadow duration-200">
            {isCustom && resume.customDocument ? (
              <CustomDocumentMiniPreview document={resume.customDocument} />
            ) : (
              <TemplateMiniPreview template={templateDef} liveData={resume.resumeData} />
            )}
          </div>
        </button>

        {/* Card Content */}
        <div className="p-4 flex flex-col flex-1 justify-between gap-4">
          <div className="min-w-0">
            {isRenaming ? (
              <form onSubmit={handleSaveRename} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  aria-label="Rename resume title"
                  autoFocus
                  disabled={isBusy}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-semibold rounded-lg border border-indigo-500 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  aria-label="Save resume name"
                  className="w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftTitle(resume.title);
                    setIsRenaming(false);
                  }}
                  aria-label="Cancel rename"
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                {resume.title}
              </h3>
            )}

            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 tabular-nums truncate">
              {isCustom ? "Custom Design" : templateDef.name} &middot; Updated{" "}
              {formatUpdatedDate(resume.updatedAt)}
            </p>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onEdit(resume)}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Continue Editing</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-slate-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => onEdit(resume)}
                className="flex items-center justify-center gap-1 py-2 min-h-[38px] rounded-lg text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                title="Edit Resume"
              >
                <Edit3 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Edit</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDraftTitle(resume.title);
                  setIsRenaming(true);
                }}
                className="flex items-center justify-center gap-1 py-2 min-h-[38px] rounded-lg text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                title="Rename Resume"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Rename</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleDuplicate}
                className="flex items-center justify-center gap-1 py-2 min-h-[38px] rounded-lg text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-50"
                title="Duplicate Resume"
              >
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Copy</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center justify-center gap-1 py-2 min-h-[38px] rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer disabled:opacity-50"
                title="Delete Resume"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Delete</span>
              </button>
            </div>
          </div>
        </div>
      </article>

      {/* In-App Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`delete-confirm-${resume._id}`}
          onClick={() => !isBusy && setShowDeleteConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white dark:bg-[#171717] border border-slate-200 dark:border-neutral-800 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3
                  id={`delete-confirm-${resume._id}`}
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  Delete &ldquo;{resume.title}&rdquo;?
                </h3>
                <p className="text-sm text-slate-600 dark:text-neutral-400 mt-1">
                  This permanently removes this resume from your saved workspace. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2.5 min-h-[40px] rounded-lg border border-slate-300 dark:border-neutral-700 text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 min-h-[40px] rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                Delete Resume
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
