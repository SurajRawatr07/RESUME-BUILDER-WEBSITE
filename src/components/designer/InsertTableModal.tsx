import React, { useState, useEffect } from 'react';
import { X, Table as TableIcon, Plus } from 'lucide-react';
import {
  TABLE_TEMPLATE_PRESETS,
  createTableBlock,
  createTableFromPreset,
} from '@/lib/customDesignerTemplates';
import { DocumentTheme, TableBlock } from '@/types/customDesigner';

interface InsertTableModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: DocumentTheme;
  onInsertTable: (table: TableBlock) => void;
}

const QUICK_SIZES = [
  { rows: 3, cols: 3, label: '3 × 3' },
  { rows: 4, cols: 2, label: '4 × 2' },
  { rows: 4, cols: 3, label: '4 × 3' },
  { rows: 5, cols: 4, label: '5 × 4' },
];

export default function InsertTableModal({
  isOpen,
  onClose,
  theme,
  onInsertTable,
}: InsertTableModalProps) {
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(3);
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number } | null>(null);
  const [activeTab, setActiveTab] = useState<'custom' | 'templates'>('custom');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleInsertCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const safeRows = Math.max(1, Math.min(20, rows));
    const safeCols = Math.max(1, Math.min(8, cols));
    const table = createTableBlock(safeRows, safeCols, { theme });
    onInsertTable(table);
    onClose();
  };

  const handleInsertPreset = (presetId: string) => {
    const table = createTableFromPreset(presetId, theme);
    onInsertTable(table);
    onClose();
  };

  const displayRows = hoverCell ? hoverCell.r : rows;
  const displayCols = hoverCell ? hoverCell.c : cols;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="insert-table-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-white dark:bg-[#171717] border border-slate-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <TableIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2
                id="insert-table-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Insert Table
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Create a custom grid or insert an editable resume table structure.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close table modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setActiveTab('custom')}
              className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'custom'
                  ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Custom Size
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('templates')}
              className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'templates'
                  ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Table Templates
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1">
          {activeTab === 'custom' ? (
            <form onSubmit={handleInsertCustom} className="space-y-5">
              {/* Numeric Dimensions & Quick Presets */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="table-rows-input"
                        className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1"
                      >
                        Rows (1–20)
                      </label>
                      <input
                        id="table-rows-input"
                        type="number"
                        min={1}
                        max={20}
                        value={rows}
                        onChange={(e) => setRows(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="table-cols-input"
                        className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1"
                      >
                        Columns (1–8)
                      </label>
                      <input
                        id="table-cols-input"
                        type="number"
                        min={1}
                        max={8}
                        value={cols}
                        onChange={(e) => setCols(Math.max(1, Math.min(8, Number(e.target.value) || 1)))}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-neutral-400 mb-2">
                      Quick Sizes
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_SIZES.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setRows(preset.rows);
                            setCols(preset.cols);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                            rows === preset.rows && cols === preset.cols
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Interactive Visual Grid Picker (6x6) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400">
                      Visual Grid Picker
                    </span>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {displayRows} rows × {displayCols} columns
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-6 gap-1.5 p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900"
                    onMouseLeave={() => setHoverCell(null)}
                  >
                    {Array.from({ length: 6 }).map((_, rIdx) =>
                      Array.from({ length: 6 }).map((__, cIdx) => {
                        const rNum = rIdx + 1;
                        const cNum = cIdx + 1;
                        const active = rNum <= displayRows && cNum <= displayCols;
                        return (
                          <button
                            key={`${rNum}-${cNum}`}
                            type="button"
                            onMouseEnter={() => setHoverCell({ r: rNum, c: cNum })}
                            onClick={() => {
                              setRows(rNum);
                              setCols(cNum);
                            }}
                            aria-label={`Select ${rNum} rows by ${cNum} columns`}
                            className={`h-7 rounded border transition-colors cursor-pointer ${
                              active
                                ? 'bg-indigo-600/85 border-indigo-600'
                                : 'bg-white dark:bg-neutral-800 border-slate-200 dark:border-neutral-700 hover:border-indigo-400'
                            }`}
                          />
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-neutral-700 text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="confirm-insert-table-btn"
                  className="inline-flex items-center gap-2 px-5 py-2 min-h-[40px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Insert {rows} × {cols} Table</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {TABLE_TEMPLATE_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-900/40 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {preset.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400">
                        {preset.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInsertPreset(preset.id)}
                      className="px-3.5 py-2 min-h-[38px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Insert Template
                    </button>
                  </div>

                  {/* Mini Table Preview */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-neutral-800">
                          {preset.headers.map((h) => (
                            <th
                              key={h}
                              className="border border-slate-300 dark:border-neutral-700 px-2.5 py-1.5 text-left font-bold text-slate-800 dark:text-neutral-200"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {preset.rows.slice(0, 1).map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="border border-slate-300 dark:border-neutral-700 px-2.5 py-1.5 text-slate-600 dark:text-neutral-300"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
