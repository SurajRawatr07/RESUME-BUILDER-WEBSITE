import React, { useEffect } from 'react';
import { X, Download, Printer } from 'lucide-react';
import { CustomDocument, getFontCss } from '@/types/customDesigner';
import DesignerBlockRenderer from './DesignerBlockRenderer';

interface ExportPreviewModalProps {
  isOpen: boolean;
  document: CustomDocument;
  onClose: () => void;
  onDownloadPDF: () => void;
  onPrint: () => void;
}

export default function ExportPreviewModal({
  isOpen,
  document: doc,
  onClose,
  onDownloadPDF,
  onPrint,
}: ExportPreviewModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ps = doc.pageSettings;
  const isLandscape = ps.orientation === 'landscape';
  const widthPx = isLandscape ? 1123 : 794;
  const minHeightPx = isLandscape ? 794 : 1123;
  const mmToPx = (mm: number) => `${Math.round(mm * 3.78)}px`;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-900/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-preview-title"
    >
      {/* Top Bar */}
      <div className="px-4 sm:px-6 py-3 bg-white dark:bg-[#171717] border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3">
        <div>
          <h2
            id="export-preview-title"
            className="text-base font-bold text-slate-900 dark:text-white"
          >
            Export Preview — {doc.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-neutral-400 tabular-nums">
            A4 {isLandscape ? 'Landscape (297 × 210 mm)' : 'Portrait (210 × 297 mm)'} · {doc.pages.length}{' '}
            {doc.pages.length === 1 ? 'Page' : 'Pages'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-300 dark:border-neutral-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Print Resume</span>
          </button>

          <button
            type="button"
            id="export-preview-download-pdf-btn"
            onClick={onDownloadPDF}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close export preview"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Preview Area */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex flex-col items-center gap-6">
        {doc.pages.map((page, pageIdx) => (
          <div key={page.id} className="w-full flex flex-col items-center">
            <div className="text-xs text-slate-300 mb-2 tabular-nums">
              Page {pageIdx + 1} of {doc.pages.length}
            </div>
            <div className="max-w-full overflow-x-auto shadow-2xl">
              <div
                style={{
                  width: `${widthPx}px`,
                  minHeight: `${minHeightPx}px`,
                  backgroundColor: ps.backgroundColor || '#ffffff',
                  paddingTop: mmToPx(ps.marginTop),
                  paddingRight: mmToPx(ps.marginRight),
                  paddingBottom: mmToPx(ps.marginBottom),
                  paddingLeft: mmToPx(ps.marginLeft),
                  fontFamily: getFontCss(doc.theme.fontFamily),
                  border: ps.borderEnabled
                    ? `${ps.borderWidth}px solid ${ps.borderColor}`
                    : undefined,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: `${ps.sectionSpacing}px`,
                  }}
                >
                  {page.blocks.map((block) => (
                    <DesignerBlockRenderer
                      key={block.id}
                      block={block}
                      pageId={page.id}
                      theme={doc.theme}
                      readOnly
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
