import React, { useState, useEffect } from 'react';
import { X, BookmarkPlus, CheckCircle2 } from 'lucide-react';

interface SaveCustomTemplateModalProps {
  isOpen: boolean;
  defaultName: string;
  onClose: () => void;
  onSaveTemplate: (name: string, description: string) => void;
}

export default function SaveCustomTemplateModal({
  isOpen,
  defaultName,
  onClose,
  onSaveTemplate,
}: SaveCustomTemplateModalProps) {
  const [name, setName] = useState(defaultName);
  const [description, setDescription] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(defaultName || 'My Custom Template');
      setDescription('');
      setSavedSuccess(false);
    }
  }, [isOpen, defaultName]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveTemplate(name.trim(), description.trim());
    setSavedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-template-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white dark:bg-[#171717] border border-slate-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookmarkPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2
              id="save-template-modal-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Save as Custom Template
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save template dialog"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {savedSuccess ? (
          <div className="p-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Saved to My Custom Templates
            </p>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              You can now create new resumes from &ldquo;{name}&rdquo; anytime without modifying this template.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label
                htmlFor="custom-template-name-input"
                className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5"
              >
                Template Name <span className="text-red-500">*</span>
              </label>
              <input
                id="custom-template-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Academic CV with Table"
                required
                autoFocus
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="custom-template-desc-input"
                className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5"
              >
                Description (Optional)
              </label>
              <textarea
                id="custom-template-desc-input"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Notes about this layout..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-neutral-700 text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="confirm-save-custom-template-btn"
                className="px-5 py-2 min-h-[40px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                Save Template
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
