import React, { useState, useEffect } from 'react';
import { TemplateDefinition } from '../templates/registry';
import { ResumeData } from '@/types/resume';
import { X, Check, ZoomIn, ZoomOut, RotateCcw, FileText, CheckCircle2 } from 'lucide-react';
import GlowingShadow from '@/components/ui/GlowingShadow';
import { getDemoDataForTemplate } from '@/data/demoResumeData';

interface TemplatePreviewModalProps {
  template: TemplateDefinition | null;
  isOpen: boolean;
  onClose: () => void;
  onSelect: (templateId: string) => void;
  resumeData?: ResumeData;
  useDemoData?: boolean;
}

export const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  template,
  isOpen,
  onClose,
  onSelect,
  resumeData,
  useDemoData = true,
}) => {
  const [zoom, setZoom] = useState<number>(() => {
    if (typeof window === 'undefined') return 100;
    return window.innerWidth < 640 ? 60 : 100;
  });

  useEffect(() => {
    if (!isOpen) return;
    if (typeof window !== 'undefined') {
      setZoom(window.innerWidth < 640 ? 60 : 100);
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !template) return null;

  const TemplateComponent = template.component;
  const displayData = useDemoData
    ? getDemoDataForTemplate(template.id)
    : (resumeData || getDemoDataForTemplate(template.id));

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 15, 140));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 15, 45));
  const handleResetZoom = () => setZoom(typeof window !== 'undefined' && window.innerWidth < 640 ? 60 : 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-4 md:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <GlowingShadow
        variant="panel"
        interactive={false}
        rounded="rounded-xl"
        className="w-full max-w-5xl h-[92vh] max-h-[1000px]"
      >
        <div
          className="relative bg-white rounded-xl shadow-2xl flex flex-col w-full h-full overflow-hidden border border-gray-200"
          onClick={(e) => e.stopPropagation()}
        >
        {/* Modal Top Bar */}
        <div className="flex flex-wrap items-center justify-between px-3 sm:px-6 py-3 border-b border-gray-200 bg-gray-50/80 gap-2 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h3 id="template-preview-title" className="text-sm sm:text-base font-bold text-gray-900 leading-tight truncate">
                  {template.name}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-900 text-white">
                  {template.category}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-xs text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> ATS Verified
                </span>
              </div>
              <p className="text-xs text-gray-600 truncate max-w-[200px] sm:max-w-md mt-0.5">
                {template.structureNote}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Zoom Controls */}
            <div className="flex items-center gap-0.5 sm:gap-1 bg-white border border-gray-200 rounded-lg p-1 shadow-xs">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= 45}
                aria-label="Zoom out preview"
                className="p-1 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-sm disabled:opacity-40 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-xs font-medium tracking-wide px-1.5 sm:px-2 text-gray-700 min-w-[38px] text-center tabular-nums">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= 140}
                aria-label="Zoom in preview"
                className="p-1 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-sm disabled:opacity-40 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                aria-label="Reset preview zoom"
                className="p-1 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-sm cursor-pointer"
                title="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Select Button */}
            <button
              type="button"
              id="preview-modal-use-template-btn"
              onClick={() => {
                onSelect(template.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[38px] bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Use This Template</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-2 min-w-[38px] min-h-[38px] text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Canvas */}
        <div className="flex-1 overflow-auto bg-gray-100 p-3 sm:p-8 flex justify-center items-start">
          <div
            style={{
              width: `${Math.round(794 * (zoom / 100))}px`,
            }}
            className="shrink-0"
          >
            <div
              style={{
                width: '794px',
                transform: `scale(${zoom / 100})`,
                transformOrigin: 'top left',
                transition: 'transform 0.15s ease-out',
              }}
              className="shadow-xl rounded-sm overflow-hidden bg-white min-h-[297mm]"
            >
              <TemplateComponent data={displayData} />
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer */}
        <div className="px-4 py-2.5 bg-white border-t border-gray-200 flex flex-wrap items-center justify-between text-xs text-gray-500 gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-700">Best for:</span>
            <span>{template.bestFor}</span>
          </div>
          <div className="text-gray-400">
            Real LaTeX / Overleaf Typesetting • 100% Text-Based • Recruiter Approved
          </div>
        </div>
      </div>
    </GlowingShadow>
  </div>
  );
};
