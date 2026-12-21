import React, { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import {
  Type,
  Heading,
  AlignLeft,
  LayoutList,
  Table as TableIcon,
  Image as ImageIcon,
  Minus,
  List,
  ListOrdered,
  Columns2,
  Columns3,
  MoveVertical,
  Scissors,
  FolderPlus,
  Plus,
  Eye,
  EyeOff,
  Trash2,
  GripVertical,
} from 'lucide-react';
import {
  CUSTOM_SECTION_PRESETS,
  DesignerBlock,
} from '@/types/customDesigner';
import { useCustomDesignerStore } from '@/stores/customDesignerStore';
import {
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
  createTextBlock,
} from '@/lib/customDesignerTemplates';

interface DesignerElementsSidebarProps {
  onOpenInsertTable: () => void;
  onElementInserted?: () => void;
}

interface PaletteTool {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  dragKind?: string;
  action: () => void;
}

function DraggableToolButton({ tool }: { tool: PaletteTool }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${tool.id}`,
    data: { fromPalette: true, toolId: tool.id },
  });
  const Icon = tool.icon;

  return (
    <div
      ref={setNodeRef}
      className={`flex items-center rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors ${
        isDragging ? 'opacity-50 ring-2 ring-indigo-500' : ''
      }`}
    >
      <button
        type="button"
        id={`tool-${tool.id}`}
        onClick={tool.action}
        className="flex-1 flex items-center gap-2 px-2.5 py-2 min-h-[38px] text-left text-xs font-medium text-slate-800 dark:text-neutral-200 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer min-w-0"
      >
        <Icon className="w-3.5 h-3.5 text-slate-500 dark:text-neutral-400 shrink-0" />
        <span className="truncate">{tool.label}</span>
      </button>
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Drag ${tool.label}`}
        title="Drag onto canvas"
        className="px-1.5 py-2 text-slate-400 hover:text-indigo-600 cursor-grab active:cursor-grabbing shrink-0"
      >
        <GripVertical className="w-3 h-3" />
      </button>
    </div>
  );
}

export default function DesignerElementsSidebar({
  onOpenInsertTable,
  onElementInserted,
}: DesignerElementsSidebarProps) {
  const {
    document: doc,
    selectedBlockId,
    selectBlock,
    insertBlock,
    toggleBlockHidden,
    deleteBlock,
  } = useCustomDesignerStore();

  const [subTab, setSubTab] = useState<'elements' | 'sections' | 'outline'>('elements');
  const [customSectionName, setCustomSectionName] = useState('');

  const add = (block: DesignerBlock) => {
    insertBlock(block);
    onElementInserted?.();
  };

  const tools: PaletteTool[] = [
    {
      id: 'add-heading',
      label: 'Add Heading',
      icon: Heading,
      action: () => add(createHeadingBlock('Section Heading', 1, doc.theme)),
    },
    {
      id: 'add-paragraph',
      label: 'Add Paragraph',
      icon: AlignLeft,
      action: () => add(createParagraphBlock(undefined, doc.theme)),
    },
    {
      id: 'add-text',
      label: 'Add Text',
      icon: Type,
      action: () => add(createTextBlock(undefined, doc.theme)),
    },
    {
      id: 'add-section',
      label: 'Add Section',
      icon: LayoutList,
      action: () => add(createSectionBlock('Professional Summary', doc.theme)),
    },
    {
      id: 'insert-table',
      label: 'Insert Table',
      icon: TableIcon,
      action: () => onOpenInsertTable(),
    },
    {
      id: 'add-bullet-list',
      label: 'Add Bullet List',
      icon: List,
      action: () => add(createBulletListBlock(undefined, doc.theme)),
    },
    {
      id: 'add-numbered-list',
      label: 'Add Numbered List',
      icon: ListOrdered,
      action: () => add(createNumberedListBlock(undefined, doc.theme)),
    },
    {
      id: 'add-two-column',
      label: 'Add Two-Column Layout',
      icon: Columns2,
      action: () => add(createColumnsBlock(2, [50, 50], doc.theme)),
    },
    {
      id: 'add-three-column',
      label: 'Add Three-Column Layout',
      icon: Columns3,
      action: () => add(createColumnsBlock(3, [33.33, 33.34, 33.33], doc.theme)),
    },
    {
      id: 'add-image',
      label: 'Add Image',
      icon: ImageIcon,
      action: () => add(createImageBlock()),
    },
    {
      id: 'add-divider',
      label: 'Add Divider',
      icon: Minus,
      action: () => add(createDividerBlock(doc.theme)),
    },
    {
      id: 'add-spacer',
      label: 'Add Spacer',
      icon: MoveVertical,
      action: () => add(createSpacerBlock(16)),
    },
    {
      id: 'add-page-break',
      label: 'Add Page Break',
      icon: Scissors,
      action: () => add(createPageBreakBlock()),
    },
  ];

  const handleAddCustomSection = (e: React.FormEvent) => {
    e.preventDefault();
    const title = customSectionName.trim() || 'Custom Section';
    add(createSectionBlock(title, doc.theme));
    setCustomSectionName('');
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#171717]">
      {/* Sub-navigation Tabs */}
      <div className="p-2.5 border-b border-slate-200 dark:border-neutral-800">
        <div className="grid grid-cols-3 p-0.5 rounded-lg bg-slate-100 dark:bg-neutral-900 text-xs font-semibold">
          {(['elements', 'sections', 'outline'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSubTab(tab)}
              className={`py-1.5 rounded-md capitalize transition-colors cursor-pointer ${
                subTab === tab
                  ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {subTab === 'elements' && (
          <>
            {/* Highlighted Insert Table Button */}
            <button
              type="button"
              id="sidebar-insert-table-btn"
              onClick={onOpenInsertTable}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 min-h-[42px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <TableIcon className="w-4 h-4" />
              <span>Insert Table</span>
            </button>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 px-0.5">
                Elements &amp; Content
              </p>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400 px-0.5 pb-1">
                Click to add or drag handle onto canvas.
              </p>
              <div className="space-y-1.5">
                {tools.map((tool) => (
                  <DraggableToolButton key={tool.id} tool={tool} />
                ))}
              </div>
            </div>

            {/* Quick Custom Section Creator */}
            <form
              onSubmit={handleAddCustomSection}
              className="pt-3 border-t border-slate-200 dark:border-neutral-800 space-y-2"
            >
              <label
                htmlFor="quick-custom-section-input"
                className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Add Custom Section</span>
              </label>
              <div className="flex gap-1.5">
                <input
                  id="quick-custom-section-input"
                  type="text"
                  value={customSectionName}
                  onChange={(e) => setCustomSectionName(e.target.value)}
                  placeholder="Section title..."
                  className="flex-1 min-w-0 px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  id="quick-custom-section-submit"
                  className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0"
                >
                  Add
                </button>
              </div>
            </form>
          </>
        )}

        {subTab === 'sections' && (
          <div className="space-y-3">
            <form onSubmit={handleAddCustomSection} className="space-y-2">
              <label
                htmlFor="sections-tab-custom-input"
                className="block text-xs font-semibold text-slate-700 dark:text-neutral-300"
              >
                Create Custom Section
              </label>
              <div className="flex gap-1.5">
                <input
                  id="sections-tab-custom-input"
                  type="text"
                  value={customSectionName}
                  onChange={(e) => setCustomSectionName(e.target.value)}
                  placeholder="e.g., Patents, Volunteer Work"
                  className="flex-1 min-w-0 px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  Add
                </button>
              </div>
            </form>

            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-neutral-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Resume Section Presets
              </p>
              <div className="space-y-1">
                {CUSTOM_SECTION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => add(createSectionBlock(preset, doc.theme))}
                    className="w-full flex items-center justify-between px-2.5 py-2 min-h-[36px] rounded-lg border border-slate-200 dark:border-neutral-800 text-xs font-medium text-slate-800 dark:text-neutral-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    <span className="truncate">{preset}</span>
                    <Plus className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-neutral-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Column Layouts
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { label: 'Two Columns (50 / 50)', count: 2 as const, widths: [50, 50] },
                  { label: 'Left Sidebar (32 / 68)', count: 2 as const, widths: [32, 68] },
                  { label: 'Right Sidebar (68 / 32)', count: 2 as const, widths: [68, 32] },
                  { label: 'Three Columns (33 / 33 / 33)', count: 3 as const, widths: [33.33, 33.34, 33.33] },
                ].map((layout) => (
                  <button
                    key={layout.label}
                    type="button"
                    onClick={() => add(createColumnsBlock(layout.count, layout.widths, doc.theme))}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 text-xs font-medium text-slate-700 dark:text-neutral-200 hover:border-indigo-400 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <span>{layout.label}</span>
                    <Plus className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {subTab === 'outline' && (
          <div className="space-y-3">
            {doc.pages.map((page, pageIdx) => (
              <div key={page.id} className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400 tabular-nums">
                  Page {pageIdx + 1} ({page.blocks.length})
                </p>
                {page.blocks.length === 0 ? (
                  <p className="text-xs text-slate-400 italic px-1">Empty page</p>
                ) : (
                  <div className="space-y-1">
                    {page.blocks.map((blk) => {
                      const label =
                        blk.type === 'section'
                          ? blk.title || 'Section'
                          : blk.type === 'heading' || blk.type === 'paragraph' || blk.type === 'text'
                          ? blk.text.slice(0, 26) || blk.type
                          : blk.type === 'table'
                          ? `Table (${blk.rows.length}×${blk.columnWidths.length})`
                          : blk.type === 'columns'
                          ? `${blk.columnCount}-Column Grid`
                          : blk.type;
                      const active = selectedBlockId === blk.id;
                      return (
                        <div
                          key={blk.id}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs transition-colors ${
                            active
                              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 font-semibold'
                              : 'border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-300'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => selectBlock(blk.id, page.id)}
                            className="flex-1 text-left truncate cursor-pointer"
                          >
                            {label}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleBlockHidden(blk.id)}
                            aria-label="Toggle visibility"
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                          >
                            {blk.hidden ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBlock(blk.id)}
                            aria-label="Delete block"
                            className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
