import React, { useState, useEffect } from 'react';
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Copy,
  Trash2,
  RotateCcw,
  Combine,
  Split,
  Plus,
  Upload,
} from 'lucide-react';
import {
  DESIGNER_COLOR_PRESETS,
  DESIGNER_FONT_FAMILIES,
  DesignerFontFamily,
  HorizontalAlign,
  SectionHeadingStyle,
  SimpleAlign,
  TextStyle,
  VerticalAlign,
  BlockBoxStyle,
} from '@/types/customDesigner';
import {
  findBlockById,
  useCustomDesignerStore,
} from '@/stores/customDesignerStore';
import {
  createBulletListBlock,
  createColumnsBlock,
  createParagraphBlock,
  createTableBlock,
} from '@/lib/customDesignerTemplates';

interface DesignerPropertiesPanelProps {
  initialTab?: 'element' | 'page';
}

export default function DesignerPropertiesPanel({
  initialTab = 'element',
}: DesignerPropertiesPanelProps) {
  const {
    document: doc,
    selectedBlockId,
    selectedPageId,
    selectedCellRange,
    setSelectedCellRange,
    updateBlock,
    deleteBlock,
    duplicateBlock,
    insertBlock,
    updatePageSettings,
    updateTheme,
    resetStyling,
    addTableRow,
    deleteTableRow,
    addTableColumn,
    deleteTableColumn,
    updateTableCellStyle,
    mergeSelectedCells,
    splitMergedCell,
    setTableColumnWidth,
    setTableRowHeight,
    updateTableStyle,
  } = useCustomDesignerStore();

  const [tab, setTab] = useState<'element' | 'page'>(initialTab);
  const selectedBlock = selectedBlockId ? findBlockById(doc, selectedBlockId) : null;

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (selectedBlockId) {
      setTab('element');
    }
  }, [selectedBlockId]);

  const inputCls =
    'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500';
  const labelCls =
    'block text-[11px] font-semibold text-slate-600 dark:text-neutral-400 mb-1';

  const updateBox = (patch: Partial<BlockBoxStyle>) => {
    if (!selectedBlock) return;
    updateBlock(selectedBlock.id, (b) => ({
      ...b,
      box: { ...b.box, ...patch },
    }));
  };

  const renderTextStyleControls = (
    ts: TextStyle,
    onChange: (patch: Partial<TextStyle>) => void
  ) => (
    <div className="space-y-3">
      <div>
        <label className={labelCls}>Font Family</label>
        <select
          value={ts.fontFamily || doc.theme.fontFamily}
          onChange={(e) => onChange({ fontFamily: e.target.value as DesignerFontFamily })}
          className={inputCls}
        >
          {DESIGNER_FONT_FAMILIES.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Font Size (pt)</label>
          <input
            type="number"
            min={7}
            max={42}
            step={0.5}
            value={ts.fontSize}
            onChange={(e) => onChange({ fontSize: Number(e.target.value) || 10 })}
            className={`${inputCls} tabular-nums`}
          />
        </div>
        <div>
          <label className={labelCls}>Text Color</label>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={ts.color || '#111827'}
              onChange={(e) => onChange({ color: e.target.value })}
              className="w-8 h-8 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5 bg-transparent"
            />
            <input
              type="text"
              value={ts.color || '#111827'}
              onChange={(e) => onChange({ color: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>
      </div>

      {/* Style & Alignment toggles */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange({ bold: !ts.bold })}
            aria-label="Bold"
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              ts.bold
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-300'
            }`}
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChange({ italic: !ts.italic })}
            aria-label="Italic"
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              ts.italic
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-300'
            }`}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChange({ underline: !ts.underline })}
            aria-label="Underline"
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              ts.underline
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-300'
            }`}
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              { v: 'left', icon: AlignLeft },
              { v: 'center', icon: AlignCenter },
              { v: 'right', icon: AlignRight },
              { v: 'justify', icon: AlignJustify },
            ] as const
          ).map(({ v, icon: Icon }) => (
            <button
              key={v}
              type="button"
              onClick={() => onChange({ align: v as HorizontalAlign })}
              aria-label={`Align ${v}`}
              className={`w-7 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                ts.align === v
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Line Spacing</label>
          <input
            type="number"
            min={1}
            max={2.6}
            step={0.05}
            value={ts.lineHeight}
            onChange={(e) => onChange({ lineHeight: Number(e.target.value) || 1.4 })}
            className={`${inputCls} tabular-nums`}
          />
        </div>
        <div>
          <label className={labelCls}>Letter Spacing (px)</label>
          <input
            type="number"
            min={-1}
            max={6}
            step={0.2}
            value={ts.letterSpacing || 0}
            onChange={(e) => onChange({ letterSpacing: Number(e.target.value) || 0 })}
            className={`${inputCls} tabular-nums`}
          />
        </div>
      </div>
    </div>
  );

  const renderBoxControls = (box: BlockBoxStyle) => (
    <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-neutral-800">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
        Container &amp; Spacing
      </p>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Width (%)</label>
          <input
            type="number"
            min={20}
            max={100}
            value={box.widthPercent ?? 100}
            onChange={(e) =>
              updateBox({ widthPercent: Math.max(20, Math.min(100, Number(e.target.value) || 100)) })
            }
            className={`${inputCls} tabular-nums`}
          />
        </div>
        <div>
          <label className={labelCls}>Alignment</label>
          <select
            value={box.blockAlign || 'left'}
            onChange={(e) => updateBox({ blockAlign: e.target.value as SimpleAlign })}
            className={inputCls}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Background</label>
          <div className="flex items-center gap-1">
            <input
              type="color"
              value={box.backgroundColor || '#ffffff'}
              onChange={(e) => updateBox({ backgroundColor: e.target.value })}
              className="w-7 h-7 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5"
            />
            <button
              type="button"
              onClick={() => updateBox({ backgroundColor: '' })}
              className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-white underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
        <div>
          <label className={labelCls}>Border (px)</label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              max={6}
              value={box.borderWidth || 0}
              onChange={(e) =>
                updateBox({
                  borderWidth: Number(e.target.value) || 0,
                  borderStyle: (Number(e.target.value) || 0) > 0 ? 'solid' : 'none',
                  borderColor: box.borderColor || '#cbd5e1',
                })
              }
              className={`${inputCls} tabular-nums`}
            />
            <input
              type="color"
              value={box.borderColor || '#cbd5e1'}
              onChange={(e) => updateBox({ borderColor: e.target.value })}
              className="w-7 h-7 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5 shrink-0"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className={labelCls}>Padding (px)</label>
          <input
            type="number"
            min={0}
            max={40}
            value={box.paddingTop || 0}
            onChange={(e) => {
              const v = Math.max(0, Number(e.target.value) || 0);
              updateBox({ paddingTop: v, paddingRight: v, paddingBottom: v, paddingLeft: v });
            }}
            className={`${inputCls} tabular-nums`}
          />
        </div>
        <div>
          <label className={labelCls}>Margin Top</label>
          <input
            type="number"
            min={0}
            max={48}
            value={box.marginTop ?? 2}
            onChange={(e) => updateBox({ marginTop: Math.max(0, Number(e.target.value) || 0) })}
            className={`${inputCls} tabular-nums`}
          />
        </div>
        <div>
          <label className={labelCls}>Margin Bot</label>
          <input
            type="number"
            min={0}
            max={48}
            value={box.marginBottom ?? 6}
            onChange={(e) =>
              updateBox({ marginBottom: Math.max(0, Number(e.target.value) || 0) })
            }
            className={`${inputCls} tabular-nums`}
          />
        </div>
      </div>
    </div>
  );

  const renderElementInspector = () => {
    if (!selectedBlock) {
      return (
        <div className="py-10 px-4 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-neutral-200">
            No element selected
          </p>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Click any heading, paragraph, section, column, or table cell on the A4 canvas to customize its properties.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Header with element type + quick actions */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-neutral-800">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {selectedBlock.type} Properties
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => duplicateBlock(selectedBlock.id)}
              title="Duplicate element"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => deleteBlock(selectedBlock.id)}
              title="Delete element"
              className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Heading / Paragraph / Text / Lists */}
        {(selectedBlock.type === 'heading' ||
          selectedBlock.type === 'paragraph' ||
          selectedBlock.type === 'text' ||
          selectedBlock.type === 'bullet-list' ||
          selectedBlock.type === 'numbered-list') && (
          <>
            {selectedBlock.type === 'bullet-list' && (
              <div>
                <label className={labelCls}>Bullet Symbol</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['•', '▪', '–'] as const).map((char) => (
                    <button
                      key={char}
                      type="button"
                      onClick={() =>
                        updateBlock(selectedBlock.id, (b) =>
                          b.type === 'bullet-list' ? { ...b, bulletChar: char } : b
                        )
                      }
                      className={`py-1.5 rounded-lg border text-sm font-bold cursor-pointer ${
                        selectedBlock.bulletChar === char
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200'
                      }`}
                    >
                      {char}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {renderTextStyleControls(selectedBlock.textStyle, (patch) =>
              updateBlock(selectedBlock.id, (b) =>
                'textStyle' in b ? { ...b, textStyle: { ...b.textStyle, ...patch } } : b
              )
            )}
            {renderBoxControls(selectedBlock.box)}
          </>
        )}

        {/* Section Inspector */}
        {selectedBlock.type === 'section' && (
          <>
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Section Title</label>
                <input
                  type="text"
                  value={selectedBlock.title}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, (b) =>
                      b.type === 'section' ? { ...b, title: e.target.value } : b
                    )
                  }
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Heading Style</label>
                  <select
                    value={selectedBlock.headingStyle}
                    onChange={(e) =>
                      updateBlock(selectedBlock.id, (b) =>
                        b.type === 'section'
                          ? { ...b, headingStyle: e.target.value as SectionHeadingStyle }
                          : b
                      )
                    }
                    className={inputCls}
                  >
                    <option value="underline">Underline</option>
                    <option value="accent-bar">Accent Bar</option>
                    <option value="filled">Filled Header</option>
                    <option value="plain">Plain</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Inner Spacing (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={32}
                    value={selectedBlock.sectionSpacing}
                    onChange={(e) =>
                      updateBlock(selectedBlock.id, (b) =>
                        b.type === 'section'
                          ? { ...b, sectionSpacing: Math.max(0, Number(e.target.value) || 0) }
                          : b
                      )
                    }
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-neutral-800 space-y-2">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                  Insert Inside This Section
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock(createParagraphBlock(undefined, doc.theme), {
                        pageId: selectedPageId,
                        sectionId: selectedBlock.id,
                      })
                    }
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Paragraph</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock(createBulletListBlock(undefined, doc.theme), {
                        pageId: selectedPageId,
                        sectionId: selectedBlock.id,
                      })
                    }
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Bullets</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock(createTableBlock(3, 3, { theme: doc.theme }), {
                        pageId: selectedPageId,
                        sectionId: selectedBlock.id,
                      })
                    }
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Table</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertBlock(createColumnsBlock(2, [50, 50], doc.theme), {
                        pageId: selectedPageId,
                        sectionId: selectedBlock.id,
                      })
                    }
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>2 Columns</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-neutral-800">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-2">
                Heading Typography
              </p>
              {renderTextStyleControls(selectedBlock.titleStyle, (patch) =>
                updateBlock(selectedBlock.id, (b) =>
                  b.type === 'section'
                    ? { ...b, titleStyle: { ...b.titleStyle, ...patch } }
                    : b
                )
              )}
            </div>
            {renderBoxControls(selectedBlock.box)}
          </>
        )}

        {/* Advanced Table Inspector */}
        {selectedBlock.type === 'table' && (() => {
          const range =
            selectedCellRange && selectedCellRange.tableId === selectedBlock.id
              ? selectedCellRange
              : { tableId: selectedBlock.id, startRow: 0, startCol: 0, endRow: 0, endCol: 0 };

          const activeRowIdx = Math.min(range.startRow, selectedBlock.rows.length - 1);
          const activeColIdx = Math.min(range.startCol, selectedBlock.columnWidths.length - 1);
          const activeCell = selectedBlock.rows[activeRowIdx]?.cells[activeColIdx];
          const ts = selectedBlock.tableStyle;
          const isMulti =
            range.startRow !== range.endRow || range.startCol !== range.endCol;
          const canSplit = Boolean(
            activeCell && (activeCell.rowSpan > 1 || activeCell.colSpan > 1)
          );

          return (
            <div className="space-y-4">
              {/* Row & Column Controls */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  Rows &amp; Columns (Cell R{activeRowIdx + 1}, C{activeColIdx + 1})
                </p>
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  <button
                    type="button"
                    id="prop-add-row-above"
                    onClick={() => addTableRow(selectedBlock.id, activeRowIdx, 'above')}
                    className="py-1.5 px-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 font-medium cursor-pointer"
                  >
                    + Row Above
                  </button>
                  <button
                    type="button"
                    id="prop-add-row-below"
                    onClick={() => addTableRow(selectedBlock.id, activeRowIdx, 'below')}
                    className="py-1.5 px-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 font-medium cursor-pointer"
                  >
                    + Row Below
                  </button>
                  <button
                    type="button"
                    id="prop-del-row"
                    disabled={selectedBlock.rows.length <= 1}
                    onClick={() => deleteTableRow(selectedBlock.id, activeRowIdx)}
                    className="py-1.5 px-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Del Row
                  </button>

                  <button
                    type="button"
                    id="prop-add-col-before"
                    onClick={() => addTableColumn(selectedBlock.id, activeColIdx, 'before')}
                    className="py-1.5 px-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 font-medium cursor-pointer"
                  >
                    + Col Left
                  </button>
                  <button
                    type="button"
                    id="prop-add-col-after"
                    onClick={() => addTableColumn(selectedBlock.id, activeColIdx, 'after')}
                    className="py-1.5 px-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 font-medium cursor-pointer"
                  >
                    + Col Right
                  </button>
                  <button
                    type="button"
                    id="prop-del-col"
                    disabled={selectedBlock.columnWidths.length <= 1}
                    onClick={() => deleteTableColumn(selectedBlock.id, activeColIdx)}
                    className="py-1.5 px-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Del Col
                  </button>
                </div>
              </div>

              {/* Merge & Split Controls (with Touch-Friendly Range Picker) */}
              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-neutral-800">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  Merge &amp; Split Cells
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className={labelCls}>End Row</label>
                    <input
                      id="prop-merge-end-row"
                      type="number"
                      min={1}
                      max={selectedBlock.rows.length}
                      value={range.endRow + 1}
                      onChange={(e) => {
                        const rEnd = Math.max(
                          0,
                          Math.min(selectedBlock.rows.length - 1, (Number(e.target.value) || 1) - 1)
                        );
                        setSelectedCellRange({ ...range, endRow: rEnd });
                      }}
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>End Column</label>
                    <input
                      id="prop-merge-end-col"
                      type="number"
                      min={1}
                      max={selectedBlock.columnWidths.length}
                      value={range.endCol + 1}
                      onChange={(e) => {
                        const cEnd = Math.max(
                          0,
                          Math.min(
                            selectedBlock.columnWidths.length - 1,
                            (Number(e.target.value) || 1) - 1
                          )
                        );
                        setSelectedCellRange({ ...range, endCol: cEnd });
                      }}
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    id="prop-merge-cells-btn"
                    disabled={!isMulti}
                    onClick={() => mergeSelectedCells(selectedBlock.id, range)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Combine className="w-3.5 h-3.5" />
                    <span>Merge Cells</span>
                  </button>
                  <button
                    type="button"
                    id="prop-split-cell-btn"
                    disabled={!canSplit}
                    onClick={() =>
                      splitMergedCell(selectedBlock.id, activeRowIdx, activeColIdx)
                    }
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 text-xs font-semibold text-slate-800 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                  >
                    <Split className="w-3.5 h-3.5" />
                    <span>Split Cell</span>
                  </button>
                </div>
              </div>

              {/* Selected Cell Formatting */}
              {activeCell && (
                <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-neutral-800">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Cell Formatting
                  </p>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateTableCellStyle(selectedBlock.id, range, {
                            bold: !activeCell.style.bold,
                          })
                        }
                        aria-label="Cell bold"
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                          activeCell.style.bold
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-neutral-700'
                        }`}
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateTableCellStyle(selectedBlock.id, range, {
                            italic: !activeCell.style.italic,
                          })
                        }
                        aria-label="Cell italic"
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                          activeCell.style.italic
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-neutral-700'
                        }`}
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateTableCellStyle(selectedBlock.id, range, {
                            underline: !activeCell.style.underline,
                          })
                        }
                        aria-label="Cell underline"
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                          activeCell.style.underline
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-neutral-700'
                        }`}
                      >
                        <Underline className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex gap-1">
                      {(['left', 'center', 'right'] as SimpleAlign[]).map((align) => {
                        const Icon =
                          align === 'center'
                            ? AlignCenter
                            : align === 'right'
                            ? AlignRight
                            : AlignLeft;
                        return (
                          <button
                            key={align}
                            type="button"
                            onClick={() =>
                              updateTableCellStyle(selectedBlock.id, range, {
                                textAlign: align,
                              })
                            }
                            aria-label={`Cell align ${align}`}
                            className={`w-7 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                              (activeCell.style.textAlign || 'left') === align
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'border-slate-300 dark:border-neutral-700'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Vertical Align</label>
                      <select
                        value={activeCell.style.verticalAlign || 'middle'}
                        onChange={(e) =>
                          updateTableCellStyle(selectedBlock.id, range, {
                            verticalAlign: e.target.value as VerticalAlign,
                          })
                        }
                        className={inputCls}
                      >
                        <option value="top">Top</option>
                        <option value="middle">Middle</option>
                        <option value="bottom">Bottom</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Cell Font (pt)</label>
                      <input
                        type="number"
                        min={7}
                        max={22}
                        step={0.5}
                        value={activeCell.style.fontSize || ts.fontSize}
                        onChange={(e) =>
                          updateTableCellStyle(selectedBlock.id, range, {
                            fontSize: Number(e.target.value) || 9.5,
                          })
                        }
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Cell Text Color</label>
                      <input
                        type="color"
                        value={activeCell.style.color || ts.textColor || '#1f2937'}
                        onChange={(e) =>
                          updateTableCellStyle(selectedBlock.id, range, {
                            color: e.target.value,
                          })
                        }
                        className="w-full h-8 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Cell Background</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="color"
                          value={activeCell.style.backgroundColor || '#ffffff'}
                          onChange={(e) =>
                            updateTableCellStyle(selectedBlock.id, range, {
                              backgroundColor: e.target.value,
                            })
                          }
                          className="flex-1 h-8 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateTableCellStyle(selectedBlock.id, range, {
                              backgroundColor: '',
                            })
                          }
                          className="text-[11px] text-slate-500 underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Col {activeColIdx + 1} Width (%)</label>
                      <input
                        type="number"
                        min={8}
                        max={85}
                        value={Math.round(selectedBlock.columnWidths[activeColIdx] || 25)}
                        onChange={(e) =>
                          setTableColumnWidth(
                            selectedBlock.id,
                            activeColIdx,
                            Number(e.target.value) || 25
                          )
                        }
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Row {activeRowIdx + 1} Height (px)</label>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        placeholder="Auto"
                        value={selectedBlock.rows[activeRowIdx]?.height || ''}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setTableRowHeight(
                            selectedBlock.id,
                            activeRowIdx,
                            v > 0 ? v : undefined
                          );
                        }}
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Table-Wide Appearance */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-neutral-800">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  Table Style &amp; Borders
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>Table Width (%)</label>
                    <input
                      type="number"
                      min={40}
                      max={100}
                      value={ts.widthPercent}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, {
                          widthPercent: Math.max(40, Math.min(100, Number(e.target.value) || 100)),
                        })
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Alignment</label>
                    <select
                      value={ts.alignment}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, {
                          alignment: e.target.value as SimpleAlign,
                        })
                      }
                      className={inputCls}
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={labelCls}>Cell Pad</label>
                    <input
                      type="number"
                      min={2}
                      max={18}
                      value={ts.cellPadding}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, {
                          cellPadding: Math.max(2, Number(e.target.value) || 6),
                        })
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Border (px)</label>
                    <input
                      type="number"
                      min={0.5}
                      max={3}
                      step={0.5}
                      value={ts.borderWidth}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, {
                          borderWidth: Math.max(0.5, Number(e.target.value) || 1),
                        })
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Border Color</label>
                    <input
                      type="color"
                      value={ts.borderColor}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, { borderColor: e.target.value })
                      }
                      className="w-full h-8 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>Header Bg</label>
                    <input
                      type="color"
                      value={ts.headerBgColor}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, { headerBgColor: e.target.value })
                      }
                      className="w-full h-8 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Header Text</label>
                    <input
                      type="color"
                      value={ts.headerTextColor}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, { headerTextColor: e.target.value })
                      }
                      className="w-full h-8 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5"
                    />
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ts.borderEnabled}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, { borderEnabled: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Show table borders</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ts.headerBold}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, { headerBold: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Bold header row</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ts.stripedRows}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, { stripedRows: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Alternating row shading</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ts.repeatHeaderOnPageBreak}
                      onChange={(e) =>
                        updateTableStyle(selectedBlock.id, {
                          repeatHeaderOnPageBreak: e.target.checked,
                        })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Repeat header row across PDF pages</span>
                  </label>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Columns Inspector */}
        {selectedBlock.type === 'columns' && (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Column Layout Presets</label>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {[
                  { label: '50 / 50', count: 2 as const, widths: [50, 50] },
                  { label: '32 / 68 Left', count: 2 as const, widths: [32, 68] },
                  { label: '68 / 32 Right', count: 2 as const, widths: [68, 32] },
                  { label: '3 Columns', count: 3 as const, widths: [33.33, 33.34, 33.33] },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      updateBlock(selectedBlock.id, (b) => {
                        if (b.type !== 'columns') return b;
                        const cols = [...b.columns];
                        while (cols.length < preset.count) {
                          cols.push({
                            id: `col_${Date.now()}_${cols.length}`,
                            padding: 6,
                            blocks: [createParagraphBlock('Column content...', doc.theme)],
                          });
                        }
                        return {
                          ...b,
                          columnCount: preset.count,
                          columnWidths: preset.widths,
                          columns: cols.slice(0, preset.count),
                        };
                      })
                    }
                    className="py-1.5 px-2 rounded-lg border border-slate-300 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 font-medium cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>Column Gap ({selectedBlock.gapPx}px)</label>
              <input
                type="range"
                min={4}
                max={36}
                value={selectedBlock.gapPx}
                onChange={(e) =>
                  updateBlock(selectedBlock.id, (b) =>
                    b.type === 'columns' ? { ...b, gapPx: Number(e.target.value) } : b
                  )
                }
                className="w-full"
              />
            </div>

            {selectedBlock.columnWidths.map((w, idx) => (
              <div key={idx} className="space-y-1.5 p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Column {idx + 1}</span>
                  <span className="tabular-nums">{Math.round(w)}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={80}
                  value={Math.round(w)}
                  onChange={(e) => {
                    const nextVal = Number(e.target.value);
                    updateBlock(selectedBlock.id, (b) => {
                      if (b.type !== 'columns') return b;
                      const widths = [...b.columnWidths];
                      widths[idx] = nextVal;
                      const rem = 100 - nextVal;
                      const otherSum = widths.reduce(
                        (s, val, i) => (i === idx ? s : s + val),
                        0
                      );
                      const normalized = widths.map((val, i) =>
                        i === idx
                          ? nextVal
                          : otherSum > 0
                          ? Number(((val / otherSum) * rem).toFixed(2))
                          : Number((rem / (widths.length - 1)).toFixed(2))
                      );
                      return { ...b, columnWidths: normalized };
                    });
                  }}
                  className="w-full"
                />
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Bg</span>
                  <input
                    type="color"
                    value={selectedBlock.columns[idx]?.backgroundColor || '#ffffff'}
                    onChange={(e) =>
                      updateBlock(selectedBlock.id, (b) => {
                        if (b.type !== 'columns') return b;
                        const cols = [...b.columns];
                        cols[idx] = { ...cols[idx], backgroundColor: e.target.value };
                        return { ...b, columns: cols };
                      })
                    }
                    className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(selectedBlock.id, (b) => {
                        if (b.type !== 'columns') return b;
                        const cols = [...b.columns];
                        cols[idx] = { ...cols[idx], backgroundColor: '' };
                        return { ...b, columns: cols };
                      })
                    }
                    className="text-[11px] text-slate-500 underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            ))}
            {renderBoxControls(selectedBlock.box)}
          </div>
        )}

        {/* Image Inspector */}
        {selectedBlock.type === 'image' && (
          <div className="space-y-3">
            <label className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-slate-300 dark:border-neutral-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{selectedBlock.src ? 'Replace Image' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    updateBlock(selectedBlock.id, (b) =>
                      b.type === 'image' ? { ...b, src: String(reader.result) } : b
                    );
                  };
                  reader.readAsDataURL(file);
                }}
                className="hidden"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Width (px)</label>
                <input
                  type="number"
                  min={32}
                  max={640}
                  value={selectedBlock.widthPx}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, (b) =>
                      b.type === 'image' ? { ...b, widthPx: Number(e.target.value) || 96 } : b
                    )
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={selectedBlock.borderRadius}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, (b) =>
                      b.type === 'image'
                        ? { ...b, borderRadius: Math.max(0, Number(e.target.value) || 0) }
                        : b
                    )
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Alignment</label>
              <select
                value={selectedBlock.align}
                onChange={(e) =>
                  updateBlock(selectedBlock.id, (b) =>
                    b.type === 'image' ? { ...b, align: e.target.value as SimpleAlign } : b
                  )
                }
                className={inputCls}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>
        )}

        {/* Divider Inspector */}
        {selectedBlock.type === 'divider' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Color</label>
                <input
                  type="color"
                  value={selectedBlock.color}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, (b) =>
                      b.type === 'divider' ? { ...b, color: e.target.value } : b
                    )
                  }
                  className="w-full h-8 rounded border border-slate-300 cursor-pointer p-0.5"
                />
              </div>
              <div>
                <label className={labelCls}>Thickness (px)</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={selectedBlock.thickness}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, (b) =>
                      b.type === 'divider'
                        ? { ...b, thickness: Math.max(1, Number(e.target.value) || 1) }
                        : b
                    )
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Style</label>
                <select
                  value={selectedBlock.lineStyle}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, (b) =>
                      b.type === 'divider'
                        ? { ...b, lineStyle: e.target.value as 'solid' | 'dashed' | 'dotted' }
                        : b
                    )
                  }
                  className={inputCls}
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Width (%)</label>
                <input
                  type="number"
                  min={20}
                  max={100}
                  value={selectedBlock.widthPercent}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, (b) =>
                      b.type === 'divider'
                        ? { ...b, widthPercent: Math.max(20, Math.min(100, Number(e.target.value) || 100)) }
                        : b
                    )
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
          </div>
        )}

        {/* Spacer Inspector */}
        {selectedBlock.type === 'spacer' && (
          <div>
            <label className={labelCls}>Spacer Height ({selectedBlock.heightPx}px)</label>
            <input
              type="range"
              min={4}
              max={120}
              value={selectedBlock.heightPx}
              onChange={(e) =>
                updateBlock(selectedBlock.id, (b) =>
                  b.type === 'spacer' ? { ...b, heightPx: Number(e.target.value) } : b
                )
              }
              className="w-full"
            />
          </div>
        )}
      </div>
    );
  };

  const renderPageAndStyleInspector = () => {
    const ps = doc.pageSettings;
    const th = doc.theme;

    return (
      <div className="space-y-5">
        {/* Page Settings */}
        <div className="space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            A4 Page Settings
          </p>

          <div className="grid grid-cols-2 gap-1.5">
            {(['portrait', 'landscape'] as const).map((ori) => (
              <button
                key={ori}
                type="button"
                onClick={() => updatePageSettings({ orientation: ori })}
                className={`py-2 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                  ps.orientation === ori
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200'
                }`}
              >
                {ori}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['Top (mm)', 'marginTop'],
                ['Bottom (mm)', 'marginBottom'],
                ['Left (mm)', 'marginLeft'],
                ['Right (mm)', 'marginRight'],
              ] as const
            ).map(([label, key]) => (
              <div key={key}>
                <label className={labelCls}>{label}</label>
                <input
                  type="number"
                  min={5}
                  max={35}
                  value={ps[key]}
                  onChange={(e) =>
                    updatePageSettings({
                      [key]: Math.max(5, Math.min(35, Number(e.target.value) || 12)),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Section Gap (px)</label>
              <input
                type="number"
                min={0}
                max={36}
                value={ps.sectionSpacing}
                onChange={(e) =>
                  updatePageSettings({
                    sectionSpacing: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Page Background</label>
              <input
                type="color"
                value={ps.backgroundColor}
                onChange={(e) => updatePageSettings({ backgroundColor: e.target.value })}
                className="w-full h-8 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ps.borderEnabled}
                onChange={(e) => updatePageSettings({ borderEnabled: e.target.checked })}
              />
              <span>Page Border</span>
            </label>
            {ps.borderEnabled && (
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={ps.borderColor}
                  onChange={(e) => updatePageSettings({ borderColor: e.target.value })}
                  className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                />
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={ps.borderWidth}
                  onChange={(e) =>
                    updatePageSettings({ borderWidth: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-12 px-1.5 py-1 text-xs rounded border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 tabular-nums"
                />
              </div>
            )}
          </div>
        </div>

        {/* Global Typography */}
        <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-neutral-800">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Global Typography
          </p>

          <div>
            <label htmlFor="global-font-select" className={labelCls}>
              Document Font
            </label>
            <select
              id="global-font-select"
              value={th.fontFamily}
              onChange={(e) => updateTheme({ fontFamily: e.target.value as DesignerFontFamily })}
              className={inputCls}
            >
              {DESIGNER_FONT_FAMILIES.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Base Size (pt)</label>
              <input
                type="number"
                min={8}
                max={16}
                step={0.5}
                value={th.baseFontSize}
                onChange={(e) =>
                  updateTheme({ baseFontSize: Number(e.target.value) || 10.5 })
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Line Height</label>
              <input
                type="number"
                min={1.1}
                max={2.2}
                step={0.05}
                value={th.lineHeight}
                onChange={(e) =>
                  updateTheme({ lineHeight: Number(e.target.value) || 1.45 })
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>
        </div>

        {/* Color Presets & Custom Palette */}
        <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-neutral-800">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Color Presets
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {DESIGNER_COLOR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  updateTheme({
                    primaryColor: preset.primaryColor,
                    accentColor: preset.accentColor,
                    headingColor: preset.headingColor,
                    bodyColor: preset.bodyColor,
                    backgroundColor: preset.backgroundColor,
                  })
                }
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-800 hover:border-indigo-400 text-left text-xs font-medium cursor-pointer"
              >
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
                  style={{ backgroundColor: preset.primaryColor }}
                />
                <span className="truncate">{preset.name}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {(
              [
                ['Primary', 'primaryColor'],
                ['Accent', 'accentColor'],
                ['Headings', 'headingColor'],
                ['Body Text', 'bodyColor'],
              ] as const
            ).map(([label, key]) => (
              <div key={key}>
                <label className={labelCls}>{label}</label>
                <input
                  type="color"
                  value={th[key]}
                  onChange={(e) => updateTheme({ [key]: e.target.value })}
                  className="w-full h-8 rounded border border-slate-300 dark:border-neutral-700 cursor-pointer p-0.5"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Reset Styling */}
        <div className="pt-3 border-t border-slate-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={resetStyling}
            className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 text-xs font-semibold text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Styling to Defaults</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#171717]">
      {/* Inspector Mode Switcher */}
      <div className="p-2.5 border-b border-slate-200 dark:border-neutral-800">
        <div className="grid grid-cols-2 p-0.5 rounded-lg bg-slate-100 dark:bg-neutral-900 text-xs font-semibold">
          <button
            type="button"
            id="inspector-tab-element"
            onClick={() => setTab('element')}
            className={`py-1.5 rounded-md transition-colors cursor-pointer ${
              tab === 'element'
                ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Element
          </button>
          <button
            type="button"
            id="inspector-tab-page"
            onClick={() => setTab('page')}
            className={`py-1.5 rounded-md transition-colors cursor-pointer ${
              tab === 'page'
                ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Page &amp; Style
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5">
        {tab === 'element' ? renderElementInspector() : renderPageAndStyleInspector()}
      </div>
    </div>
  );
}
