import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import {
  ArrowLeft,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Save,
  BookmarkPlus,
  Download,
  Printer,
  Eye,
  Plus,
  Trash2,
  Layers,
  SlidersHorizontal,
  Palette,
  FileText,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { customTemplateStorage } from '@/lib/customDesignerStorage';
import {
  createBlankCustomDocument,
  createBulletListBlock,
  createColumnsBlock,
  createDividerBlock,
  createHeadingBlock,
  createImageBlock,
  createNumberedListBlock,
  createPageBreakBlock,
  createParagraphBlock,
  createSectionBlock,
  createSpacerBlock,
  createTableBlock,
  createTextBlock,
} from '@/lib/customDesignerTemplates';
import { exportCustomDocumentToPDF } from '@/lib/customPdfExport';
import {
  BlockContainerTarget,
  useCustomDesignerStore,
} from '@/stores/customDesignerStore';
import { CustomPage, DesignerBlock, getFontCss } from '@/types/customDesigner';
import DesignerElementsSidebar from '@/components/designer/DesignerElementsSidebar';
import DesignerPropertiesPanel from '@/components/designer/DesignerPropertiesPanel';
import DesignerBlockRenderer from '@/components/designer/DesignerBlockRenderer';
import InsertTableModal from '@/components/designer/InsertTableModal';
import SaveCustomTemplateModal from '@/components/designer/SaveCustomTemplateModal';
import ExportPreviewModal from '@/components/designer/ExportPreviewModal';

type MobileTab = 'canvas' | 'elements' | 'properties' | 'style';

function DroppablePageSheet({
  page,
  pageIndex,
  totalPages,
  zoom,
  isSelectedPage,
  onSelectPage,
  onRemovePage,
  onOpenInsertTable,
}: {
  page: CustomPage;
  pageIndex: number;
  totalPages: number;
  zoom: number;
  isSelectedPage: boolean;
  onSelectPage: () => void;
  onRemovePage: () => void;
  onOpenInsertTable: () => void;
}) {
  const { document: doc, selectBlock, insertBlock } = useCustomDesignerStore();
  const droppableId = `container:page:${page.id}`;
  const { setNodeRef, isOver } = useDroppable({ id: droppableId });

  const ps = doc.pageSettings;
  const isLandscape = ps.orientation === 'landscape';
  const baseWidthPx = isLandscape ? 1123 : 794;
  const baseHeightPx = isLandscape ? 794 : 1123;
  const mmToPx = (mm: number) => `${Math.round(mm * 3.78)}px`;

  return (
    <div className="flex flex-col items-center">
      {/* Page Header Bar */}
      <div
        className="w-full flex items-center justify-between mb-2 px-1 no-print"
        style={{ maxWidth: `${Math.round(baseWidthPx * zoom)}px` }}
      >
        <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400 tabular-nums">
          Page {pageIndex + 1} of {totalPages} · A4 {isLandscape ? 'Landscape' : 'Portrait'}
        </span>
        {totalPages > 1 && (
          <button
            type="button"
            onClick={onRemovePage}
            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove Page</span>
          </button>
        )}
      </div>

      {/* Scaled A4 Wrapper (exact bounding box so scrolling & zoom feel crisp) */}
      <div
        style={{
          width: `${Math.round(baseWidthPx * zoom)}px`,
          minHeight: `${Math.round(baseHeightPx * zoom)}px`,
        }}
        className="relative"
      >
        <div
          ref={setNodeRef}
          onClick={() => {
            onSelectPage();
            selectBlock(null, page.id);
          }}
          style={{
            width: `${baseWidthPx}px`,
            minHeight: `${baseHeightPx}px`,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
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
          className={`shadow-xl transition-shadow text-slate-900 ${
            isOver
              ? 'ring-2 ring-indigo-500'
              : isSelectedPage
              ? 'ring-1 ring-slate-300 dark:ring-neutral-700'
              : 'ring-1 ring-slate-200 dark:ring-neutral-800'
          }`}
        >
          {page.blocks.length === 0 ? (
            <div className="min-h-[420px] flex flex-col items-center justify-center text-center border-2 border-dashed border-slate-200 rounded-lg p-8 space-y-4 no-print">
              <div className="space-y-1">
                <p className="text-base font-bold text-slate-700">
                  Blank A4 Resume Canvas
                </p>
                <p className="text-xs text-slate-500 max-w-sm">
                  Click any element in the left sidebar, drag components here, or start quickly with a heading, section, or table.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    insertBlock(createHeadingBlock('Your Full Name', 1, doc.theme), {
                      pageId: page.id,
                    });
                  }}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  + Add Heading
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    insertBlock(createSectionBlock('Education', doc.theme), {
                      pageId: page.id,
                    });
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  + Add Section
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenInsertTable();
                  }}
                  className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  + Insert Table
                </button>
              </div>
            </div>
          ) : (
            <SortableContext
              items={page.blocks.map((b) => b.id)}
              strategy={verticalListSortingStrategy}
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
                  />
                ))}
              </div>
            </SortableContext>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CustomDesignerPage() {
  const { resumeId } = useParams<{ resumeId?: string }>();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const {
    resumeId: storeResumeId,
    document: doc,
    past,
    future,
    selectedPageId,
    saveStatus,
    zoom,
    loadDocument,
    setTitle,
    setZoom,
    selectPage,
    undo,
    redo,
    saveNow,
    addPage,
    removePage,
    insertBlock,
    moveBlockByDrag,
    moveBlockToContainer,
  } = useCustomDesignerStore();

  const [mobileTab, setMobileTab] = useState<MobileTab>('canvas');
  const [showInsertTableModal, setShowInsertTableModal] = useState(false);
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [showExportPreview, setShowExportPreview] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const canvasScrollRef = useRef<HTMLDivElement>(null);

  const showNotice = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  // Load resume from localStorage when opening /designer/:resumeId
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      if (resumeId && resumeId !== 'new') {
        try {
          const res = await api.resumes.getById(resumeId);
          if (active && res.success && res.resume) {
            const loadedDoc =
              res.resume.customDocument || createBlankCustomDocument(res.resume.title);
            loadDocument(res.resume._id, {
              ...loadedDoc,
              title: res.resume.title || loadedDoc.title,
            });
          }
        } catch {
          if (active) {
            loadDocument(null, createBlankCustomDocument('Custom Resume'));
          }
        }
      } else if (resumeId === 'new') {
        loadDocument(null, createBlankCustomDocument('Custom Resume'));
      }
    };

    if (resumeId && resumeId !== storeResumeId) {
      hydrate();
    }
    return () => {
      active = false;
    };
  }, [resumeId, storeResumeId, loadDocument]);

  // Responsive auto-fit zoom on small screens
  useEffect(() => {
    const updateResponsiveZoom = () => {
      const vw = window.innerWidth;
      if (vw < 640) {
        const target = Math.max(0.45, Math.min(0.62, (vw - 24) / 794));
        setZoom(target);
      } else if (vw < 1024) {
        setZoom(0.76);
      } else {
        setZoom(0.88);
      }
    };
    updateResponsiveZoom();
    window.addEventListener('resize', updateResponsiveZoom);
    return () => window.removeEventListener('resize', updateResponsiveZoom);
  }, [setZoom]);

  // Keyboard shortcuts: Undo, Redo, Manual Save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveNow().then((ok) => ok && showNotice('Resume saved'));
      } else if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          e.preventDefault();
          undo();
        }
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          e.preventDefault();
          redo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, saveNow]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const createBlockFromPaletteId = (toolId: string): DesignerBlock | null => {
    switch (toolId) {
      case 'add-heading':
        return createHeadingBlock('Section Heading', 1, doc.theme);
      case 'add-paragraph':
        return createParagraphBlock(undefined, doc.theme);
      case 'add-text':
        return createTextBlock(undefined, doc.theme);
      case 'add-section':
        return createSectionBlock('Custom Section', doc.theme);
      case 'insert-table':
        return createTableBlock(3, 3, { theme: doc.theme });
      case 'add-bullet-list':
        return createBulletListBlock(undefined, doc.theme);
      case 'add-numbered-list':
        return createNumberedListBlock(undefined, doc.theme);
      case 'add-two-column':
        return createColumnsBlock(2, [50, 50], doc.theme);
      case 'add-three-column':
        return createColumnsBlock(3, [33.33, 33.34, 33.33], doc.theme);
      case 'add-image':
        return createImageBlock();
      case 'add-divider':
        return createDividerBlock(doc.theme);
      case 'add-spacer':
        return createSpacerBlock(16);
      case 'add-page-break':
        return createPageBreakBlock();
      default:
        return null;
    }
  };

  const parseContainerTarget = (overId: string): BlockContainerTarget | null => {
    if (overId.startsWith('container:page:')) {
      return { pageId: overId.replace('container:page:', '') };
    }
    if (overId.startsWith('container:sec:')) {
      const parts = overId.split(':');
      return { pageId: parts[2], sectionId: parts[3] };
    }
    if (overId.startsWith('container:col:')) {
      const parts = overId.split(':');
      return { pageId: parts[2], columnsId: parts[3], columnId: parts[4] };
    }
    return null;
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);

    // Dragging a brand new tool from left sidebar onto canvas
    if (activeId.startsWith('palette:')) {
      const toolId = activeId.replace('palette:', '');
      const newBlock = createBlockFromPaletteId(toolId);
      if (!newBlock) return;
      const containerTarget = parseContainerTarget(overId);
      if (containerTarget) {
        insertBlock(newBlock, containerTarget);
      } else {
        insertBlock(newBlock, { pageId: selectedPageId || doc.pages[0].id });
      }
      return;
    }

    // Dragging an existing element into a column, section, or page container
    const containerTarget = parseContainerTarget(overId);
    if (containerTarget) {
      moveBlockToContainer(activeId, containerTarget);
      return;
    }

    // Reordering existing elements
    if (activeId !== overId) {
      moveBlockByDrag(activeId, overId);
    }
  };

  const handleBackToDashboard = async () => {
    await saveNow();
    await refreshUser();
    navigate('/');
  };

  const handleManualSave = async () => {
    const ok = await saveNow();
    if (ok) {
      await refreshUser();
      const latestId = useCustomDesignerStore.getState().resumeId;
      if (latestId && resumeId !== latestId) {
        navigate(`/designer/${latestId}`, { replace: true });
      }
      showNotice('Saved successfully');
    }
  };

  const handleSaveAsTemplate = (name: string, description: string) => {
    const uid = user?.id || 'local';
    customTemplateStorage.saveTemplate(uid, name, doc, description);
    showNotice(`Saved "${name}" to My Custom Templates`);
  };

  const handleDownloadPDF = async () => {
    setShowExportMenu(false);
    try {
      await exportCustomDocumentToPDF(doc, doc.title);
      showNotice('Vector PDF downloaded');
    } catch (err) {
      console.error('[CustomDesigner] PDF export failed:', err);
      showNotice('Could not generate PDF. Please try again.');
    }
  };

  const handlePrint = () => {
    setShowExportMenu(false);
    setShowExportPreview(false);
    setTimeout(() => window.print(), 100);
  };

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving...'
      : saveStatus === 'unsaved'
      ? 'Unsaved changes'
      : 'Saved';

  return (
    <div className="min-h-screen h-screen flex flex-col bg-slate-100 dark:bg-[#111111] text-slate-900 dark:text-white overflow-hidden">
      {/* Print-only clean A4 output */}
      <div className="hidden print:block bg-white text-black">
        {doc.pages.map((page) => (
          <div
            key={page.id}
            style={{
              padding: `${doc.pageSettings.marginTop}mm ${doc.pageSettings.marginRight}mm ${doc.pageSettings.marginBottom}mm ${doc.pageSettings.marginLeft}mm`,
              backgroundColor: doc.pageSettings.backgroundColor || '#ffffff',
              fontFamily: getFontCss(doc.theme.fontFamily),
              pageBreakAfter: 'always',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${doc.pageSettings.sectionSpacing}px` }}>
              {page.blocks.map((b) => (
                <DesignerBlockRenderer
                  key={b.id}
                  block={b}
                  pageId={page.id}
                  theme={doc.theme}
                  readOnly
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Top Workspace Toolbar */}
      <header className="h-14 shrink-0 px-3 sm:px-4 border-b border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] flex items-center justify-between gap-2 no-print z-30">
        {/* Left: Back + Title + Save Status */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            id="designer-back-btn"
            onClick={handleBackToDashboard}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Home</span>
          </button>

          <input
            id="designer-title-input"
            type="text"
            value={doc.title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Resume document title"
            placeholder="Custom Resume Title"
            className="w-24 xs:w-32 sm:w-48 md:w-56 min-w-0 px-2 py-1.5 text-xs sm:text-sm font-bold rounded-lg border border-transparent hover:border-slate-300 dark:hover:border-neutral-700 focus:border-indigo-500 focus:outline-none bg-transparent truncate"
          />

          <span
            id="designer-save-status"
            className="hidden md:inline-block text-xs text-slate-500 dark:text-neutral-400 whitespace-nowrap tabular-nums"
          >
            {saveLabel}
          </span>
        </div>

        {/* Center: Undo / Redo / Zoom */}
        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <button
            type="button"
            id="designer-undo-btn"
            disabled={past.length === 0}
            onClick={undo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            id="designer-redo-btn"
            disabled={future.length === 0}
            onClick={redo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 dark:bg-neutral-700 mx-1" />

          <button
            type="button"
            onClick={() => setZoom(zoom - 0.1)}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold tabular-nums w-11 text-center text-slate-600 dark:text-neutral-300">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom(zoom + 0.1)}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Save, Save as Template, Export Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            id="designer-save-btn"
            onClick={handleManualSave}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] rounded-lg border border-slate-300 dark:border-neutral-700 text-xs font-semibold text-slate-800 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button
            type="button"
            id="designer-save-template-btn"
            onClick={() => setShowSaveTemplateModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] rounded-lg border border-slate-300 dark:border-neutral-700 text-xs font-semibold text-slate-800 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
            title="Save as Custom Template"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Save as Template</span>
          </button>

          <div className="relative">
            <button
              type="button"
              id="designer-export-menu-btn"
              onClick={() => setShowExportMenu((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[38px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {showExportMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowExportMenu(false)}
                />
                <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white dark:bg-[#171717] border border-slate-200 dark:border-neutral-800 shadow-xl z-40 py-1.5 text-xs font-medium">
                  <button
                    type="button"
                    id="designer-download-pdf-btn"
                    onClick={handleDownloadPDF}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-slate-800 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-indigo-600" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    type="button"
                    id="designer-export-preview-btn"
                    onClick={() => {
                      setShowExportMenu(false);
                      setShowExportPreview(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-slate-800 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-slate-500" />
                    <span>Export Preview</span>
                  </button>
                  <button
                    type="button"
                    id="designer-print-btn"
                    onClick={handlePrint}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-slate-800 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-emerald-600" />
                    <span>Print Resume</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Compact Undo/Redo & Workspace Tab Switcher (< lg) */}
      <div className="lg:hidden shrink-0 border-b border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] no-print">
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100 dark:border-neutral-800 text-xs">
          <span className="text-slate-500 dark:text-neutral-400 tabular-nums">{saveLabel}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={past.length === 0}
              onClick={undo}
              aria-label="Undo mobile"
              className="p-1.5 rounded text-slate-700 dark:text-neutral-200 disabled:opacity-35"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={redo}
              aria-label="Redo mobile"
              className="p-1.5 rounded text-slate-700 dark:text-neutral-200 disabled:opacity-35"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowInsertTableModal(true)}
              className="ml-1 px-2.5 py-1 rounded-md bg-indigo-600 text-white font-semibold"
            >
              + Table
            </button>
          </div>
        </div>
        <div className="grid grid-cols-4 text-[11px] sm:text-xs font-semibold" role="tablist" aria-label="Designer workspace panels">
          {(
            [
              { id: 'canvas', label: 'Canvas', icon: FileText },
              { id: 'elements', label: 'Elements', icon: Layers },
              { id: 'properties', label: 'Properties', icon: SlidersHorizontal },
              { id: 'style', label: 'Style', icon: Palette },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mobileTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                id={`mobile-tab-${item.id}`}
                onClick={() => setMobileTab(item.id)}
                className={`flex items-center justify-center gap-1 px-1 py-2.5 min-h-[44px] border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/30 dark:bg-indigo-950/20'
                    : 'border-transparent text-slate-600 dark:text-neutral-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Three-Panel Workspace */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 flex min-h-0 overflow-hidden no-print">
          {/* Left Panel: Elements & Content */}
          <aside
            className={`${
              mobileTab === 'elements' ? 'flex w-full' : 'hidden'
            } lg:flex lg:w-64 xl:w-72 shrink-0 border-r border-slate-200 dark:border-neutral-800 flex-col min-h-0`}
          >
            <DesignerElementsSidebar
              onOpenInsertTable={() => setShowInsertTableModal(true)}
              onElementInserted={() => setMobileTab('canvas')}
            />
          </aside>

          {/* Center Panel: Live A4 Canvas */}
          <main
            ref={canvasScrollRef}
            className={`${
              mobileTab === 'canvas' ? 'flex' : 'hidden'
            } lg:flex flex-1 min-w-0 min-h-0 flex-col overflow-auto bg-slate-100 dark:bg-[#0d0d0d] p-3 sm:p-6 lg:p-8`}
          >
            <div className="mx-auto flex flex-col items-center gap-8 pb-12">
              {doc.pages.map((page, idx) => (
                <DroppablePageSheet
                  key={page.id}
                  page={page}
                  pageIndex={idx}
                  totalPages={doc.pages.length}
                  zoom={zoom}
                  isSelectedPage={selectedPageId === page.id}
                  onSelectPage={() => selectPage(page.id)}
                  onRemovePage={() => removePage(page.id)}
                  onOpenInsertTable={() => setShowInsertTableModal(true)}
                />
              ))}

              {/* Add Page Button */}
              <button
                type="button"
                id="designer-add-page-btn"
                onClick={addPage}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-dashed border-slate-400 dark:border-neutral-600 text-slate-700 dark:text-neutral-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 bg-white/80 dark:bg-neutral-900/80 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Page</span>
              </button>
            </div>
          </main>

          {/* Right Panel: Properties & Page Settings */}
          <aside
            className={`${
              mobileTab === 'properties' || mobileTab === 'style' ? 'flex w-full' : 'hidden'
            } lg:flex lg:w-72 xl:w-80 shrink-0 border-l border-slate-200 dark:border-neutral-800 flex-col min-h-0`}
          >
            <DesignerPropertiesPanel
              initialTab={mobileTab === 'style' ? 'page' : 'element'}
            />
          </aside>
        </div>
      </DndContext>

      {/* Modals */}
      <InsertTableModal
        isOpen={showInsertTableModal}
        onClose={() => setShowInsertTableModal(false)}
        theme={doc.theme}
        onInsertTable={(table) => {
          insertBlock(table);
          setMobileTab('canvas');
        }}
      />

      <SaveCustomTemplateModal
        isOpen={showSaveTemplateModal}
        defaultName={doc.title}
        onClose={() => setShowSaveTemplateModal(false)}
        onSaveTemplate={handleSaveAsTemplate}
      />

      <ExportPreviewModal
        isOpen={showExportPreview}
        document={doc}
        onClose={() => setShowExportPreview(false)}
        onDownloadPDF={handleDownloadPDF}
        onPrint={handlePrint}
      />

      {/* Lightweight Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold shadow-lg no-print"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
