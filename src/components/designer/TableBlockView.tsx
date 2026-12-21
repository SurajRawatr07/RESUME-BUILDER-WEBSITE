import React, { useRef, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Combine,
  Split,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  CellRange,
  DocumentTheme,
  TableBlock,
  getFontCss,
} from '@/types/customDesigner';
import { useCustomDesignerStore } from '@/stores/customDesignerStore';

interface TableBlockViewProps {
  block: TableBlock;
  theme: DocumentTheme;
  isSelected: boolean;
  readOnly?: boolean;
}

function AutoGrowCellInput({
  value,
  onChange,
  onFocus,
  onKeyDown,
  style,
  cellKey,
  registerRef,
}: {
  value: string;
  onChange: (val: string) => void;
  onFocus: (e: React.FocusEvent<HTMLTextAreaElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  style: React.CSSProperties;
  cellKey: string;
  registerRef: (key: string, el: HTMLTextAreaElement | null) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    registerRef(cellKey, ref.current);
    return () => registerRef(cellKey, null);
  }, [cellKey, registerRef]);

  useEffect(() => {
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.style.height = `${Math.max(20, ref.current.scrollHeight)}px`;
    }
  }, [value, style.fontSize]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => e.stopPropagation()}
      placeholder="..."
      style={style}
      className="w-full bg-transparent resize-none overflow-hidden focus:outline-none block leading-snug break-words"
    />
  );
}

export default function TableBlockView({
  block,
  theme,
  isSelected,
  readOnly = false,
}: TableBlockViewProps) {
  const {
    selectedCellRange,
    setSelectedCellRange,
    updateTableCellContent,
    addTableRow,
    deleteTableRow,
    addTableColumn,
    deleteTableColumn,
    mergeSelectedCells,
    splitMergedCell,
    setTableColumnWidth,
  } = useCustomDesignerStore();

  const cellInputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const registerRef = (key: string, el: HTMLTextAreaElement | null) => {
    if (el) cellInputRefs.current[key] = el;
    else delete cellInputRefs.current[key];
  };

  const activeRange: CellRange | null =
    selectedCellRange && selectedCellRange.tableId === block.id
      ? selectedCellRange
      : null;

  const isCellInSelection = (r: number, c: number) => {
    if (!activeRange) return false;
    const rMin = Math.min(activeRange.startRow, activeRange.endRow);
    const rMax = Math.max(activeRange.startRow, activeRange.endRow);
    const cMin = Math.min(activeRange.startCol, activeRange.endCol);
    const cMax = Math.max(activeRange.startCol, activeRange.endCol);
    return r >= rMin && r <= rMax && c >= cMin && c <= cMax;
  };

  const hasMultiCellSelection = Boolean(
    activeRange &&
      (activeRange.startRow !== activeRange.endRow ||
        activeRange.startCol !== activeRange.endCol)
  );

  const selectedMasterCell = activeRange
    ? block.rows[activeRange.startRow]?.cells[activeRange.startCol]
    : null;

  const canSplitSelected = Boolean(
    selectedMasterCell &&
      (selectedMasterCell.rowSpan > 1 || selectedMasterCell.colSpan > 1)
  );

  const handleCellClick = (
    e: React.MouseEvent,
    rowIndex: number,
    colIndex: number
  ) => {
    if (readOnly) return;
    e.stopPropagation();

    if (e.shiftKey && activeRange) {
      setSelectedCellRange({
        tableId: block.id,
        startRow: activeRange.startRow,
        startCol: activeRange.startCol,
        endRow: rowIndex,
        endCol: colIndex,
      });
    } else {
      setSelectedCellRange({
        tableId: block.id,
        startRow: rowIndex,
        startCol: colIndex,
        endRow: rowIndex,
        endCol: colIndex,
      });
    }
  };

  const focusNextVisibleCell = (
    fromRow: number,
    fromCol: number,
    dRow: number,
    dCol: number
  ) => {
    const numRows = block.rows.length;
    const numCols = block.rows[0]?.cells.length || 0;
    let r = fromRow;
    let c = fromCol;

    for (let step = 0; step < numRows * numCols; step++) {
      if (dCol !== 0) {
        c += dCol;
        if (c >= numCols) {
          c = 0;
          r += 1;
        } else if (c < 0) {
          c = numCols - 1;
          r -= 1;
        }
      } else {
        r += dRow;
      }

      if (r < 0 || r >= numRows || c < 0 || c >= numCols) return;
      const cell = block.rows[r]?.cells[c];
      if (cell && !cell.mergedInto) {
        setSelectedCellRange({
          tableId: block.id,
          startRow: r,
          startCol: c,
          endRow: r,
          endCol: c,
        });
        const target = cellInputRefs.current[`${r}-${c}`];
        if (target) {
          target.focus();
          target.select();
        }
        return;
      }
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    rowIndex: number,
    colIndex: number
  ) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      focusNextVisibleCell(rowIndex, colIndex, 0, e.shiftKey ? -1 : 1);
    } else if (e.key === 'ArrowDown' && (e.altKey || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      focusNextVisibleCell(rowIndex, colIndex, 1, 0);
    } else if (e.key === 'ArrowUp' && (e.altKey || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      focusNextVisibleCell(rowIndex, colIndex, -1, 0);
    } else if (e.key === 'ArrowRight' && (e.altKey || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      focusNextVisibleCell(rowIndex, colIndex, 0, 1);
    } else if (e.key === 'ArrowLeft' && (e.altKey || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      focusNextVisibleCell(rowIndex, colIndex, 0, -1);
    }
  };

  // Drag column divider to resize width
  const handleStartColumnResize = (
    e: React.MouseEvent,
    colIndex: number
  ) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const containerWidth = tableContainerRef.current?.clientWidth || 600;
    const startWidthPct = block.columnWidths[colIndex] || 25;

    const onMouseMove = (moveEvt: MouseEvent) => {
      const deltaPx = moveEvt.clientX - startX;
      const deltaPct = (deltaPx / containerWidth) * 100;
      setTableColumnWidth(block.id, colIndex, startWidthPct + deltaPct);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const ts = block.tableStyle;
  const alignMargin =
    ts.alignment === 'center'
      ? '0 auto'
      : ts.alignment === 'right'
      ? '0 0 0 auto'
      : '0 auto 0 0';

  const activeRow = activeRange ? activeRange.startRow : 0;
  const activeCol = activeRange ? activeRange.startCol : 0;

  return (
    <div className="w-full">
      {/* Contextual Inline Table Toolbar (Visible when selected in edit mode) */}
      {!readOnly && isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mb-2 flex flex-wrap items-center gap-1 p-1.5 rounded-lg bg-slate-900 text-white text-[11px] shadow-md no-print"
        >
          <button
            type="button"
            id={`tbl-add-row-above-${block.id}`}
            onClick={() => addTableRow(block.id, activeRow, 'above')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-700 transition-colors cursor-pointer"
            title="Add Row Above"
          >
            <ArrowUp className="w-3 h-3" />
            <span>+Row</span>
          </button>
          <button
            type="button"
            id={`tbl-add-row-below-${block.id}`}
            onClick={() => addTableRow(block.id, activeRow, 'below')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-700 transition-colors cursor-pointer"
            title="Add Row Below"
          >
            <ArrowDown className="w-3 h-3" />
            <span>+Row</span>
          </button>
          <button
            type="button"
            id={`tbl-del-row-${block.id}`}
            disabled={block.rows.length <= 1}
            onClick={() => deleteTableRow(block.id, activeRow)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-red-300 hover:bg-red-900/50 disabled:opacity-40 transition-colors cursor-pointer"
            title="Delete Selected Row"
          >
            <Trash2 className="w-3 h-3" />
            <span>Row</span>
          </button>

          <span className="w-px h-4 bg-slate-700 mx-0.5" />

          <button
            type="button"
            id={`tbl-add-col-before-${block.id}`}
            onClick={() => addTableColumn(block.id, activeCol, 'before')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-700 transition-colors cursor-pointer"
            title="Add Column Before"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>+Col</span>
          </button>
          <button
            type="button"
            id={`tbl-add-col-after-${block.id}`}
            onClick={() => addTableColumn(block.id, activeCol, 'after')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-700 transition-colors cursor-pointer"
            title="Add Column After"
          >
            <ArrowRight className="w-3 h-3" />
            <span>+Col</span>
          </button>
          <button
            type="button"
            id={`tbl-del-col-${block.id}`}
            disabled={block.columnWidths.length <= 1}
            onClick={() => deleteTableColumn(block.id, activeCol)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-red-300 hover:bg-red-900/50 disabled:opacity-40 transition-colors cursor-pointer"
            title="Delete Selected Column"
          >
            <Trash2 className="w-3 h-3" />
            <span>Col</span>
          </button>

          {hasMultiCellSelection && activeRange && (
            <>
              <span className="w-px h-4 bg-slate-700 mx-0.5" />
              <button
                type="button"
                id={`tbl-merge-${block.id}`}
                onClick={() => mergeSelectedCells(block.id, activeRange)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                title="Merge Selected Cells"
              >
                <Combine className="w-3 h-3" />
                <span>Merge</span>
              </button>
            </>
          )}

          {canSplitSelected && activeRange && (
            <>
              <span className="w-px h-4 bg-slate-700 mx-0.5" />
              <button
                type="button"
                id={`tbl-split-${block.id}`}
                onClick={() =>
                  splitMergedCell(block.id, activeRange.startRow, activeRange.startCol)
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
                title="Split Merged Cell"
              >
                <Split className="w-3 h-3" />
                <span>Split</span>
              </button>
            </>
          )}

          <span className="ml-auto text-[10px] text-slate-400 hidden sm:inline tabular-nums px-1">
            {block.rows.length}×{block.columnWidths.length} · Shift+Click to select range
          </span>
        </div>
      )}

      {/* Horizontal scroll wrapper so wide tables never overflow mobile page */}
      <div
        ref={tableContainerRef}
        className="w-full overflow-x-auto"
      >
        <table
          style={{
            width: `${ts.widthPercent}%`,
            margin: alignMargin,
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
            fontFamily: getFontCss(theme.fontFamily),
          }}
        >
          <colgroup>
            {block.columnWidths.map((w, idx) => (
              <col key={idx} style={{ width: `${w}%` }} />
            ))}
          </colgroup>
          <tbody>
            {block.rows.map((row, rowIndex) => {
              const isHeaderRow = Boolean(row.isHeader);
              return (
                <tr
                  key={row.id}
                  style={{
                    height: row.height ? `${row.height}px` : undefined,
                  }}
                >
                  {row.cells.map((cell, colIndex) => {
                    if (cell.mergedInto) return null;

                    const selectedCell = !readOnly && isCellInSelection(rowIndex, colIndex);
                    const cellBg =
                      cell.style.backgroundColor ||
                      (isHeaderRow
                        ? ts.headerBgColor
                        : ts.stripedRows && rowIndex % 2 === 1
                        ? ts.stripeColor
                        : 'transparent');

                    const cellColor =
                      cell.style.color ||
                      (isHeaderRow ? ts.headerTextColor : ts.textColor || theme.bodyColor);

                    const fontSizePt = cell.style.fontSize || ts.fontSize || 9.5;
                    const isBold =
                      cell.style.bold !== undefined
                        ? cell.style.bold
                        : isHeaderRow && ts.headerBold;

                    const tdStyle: React.CSSProperties = {
                      backgroundColor: cellBg,
                      color: cellColor,
                      padding: `${ts.cellPadding}px`,
                      border: ts.borderEnabled
                        ? `${ts.borderWidth}px solid ${ts.borderColor}`
                        : readOnly
                        ? 'none'
                        : '1px dashed rgba(148, 163, 184, 0.35)',
                      verticalAlign: cell.style.verticalAlign || 'middle',
                      textAlign: cell.style.textAlign || 'left',
                      wordBreak: 'break-word',
                      overflowWrap: 'anywhere',
                      position: 'relative',
                      outline: selectedCell ? '2px solid #4f46e5' : undefined,
                      outlineOffset: selectedCell ? '-2px' : undefined,
                    };

                    const textStyle: React.CSSProperties = {
                      fontSize: `${fontSizePt}pt`,
                      fontWeight: isBold ? 700 : 400,
                      fontStyle: cell.style.italic ? 'italic' : 'normal',
                      textDecoration: cell.style.underline ? 'underline' : 'none',
                      textAlign: cell.style.textAlign || 'left',
                      color: cellColor,
                      fontFamily: getFontCss(theme.fontFamily),
                    };

                    return (
                      <td
                        key={cell.id}
                        rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                        colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
                        onClick={(e) => handleCellClick(e, rowIndex, colIndex)}
                        style={tdStyle}
                      >
                        {readOnly ? (
                          <div style={{ ...textStyle, whiteSpace: 'pre-wrap' }}>
                            {cell.content}
                          </div>
                        ) : (
                          <AutoGrowCellInput
                            cellKey={`${rowIndex}-${colIndex}`}
                            registerRef={registerRef}
                            value={cell.content}
                            onChange={(val) =>
                              updateTableCellContent(block.id, rowIndex, colIndex, val)
                            }
                            onFocus={() => {
                              if (
                                !activeRange ||
                                (activeRange.startRow === activeRange.endRow &&
                                  activeRange.startCol === activeRange.endCol &&
                                  (activeRange.startRow !== rowIndex ||
                                    activeRange.startCol !== colIndex))
                              ) {
                                setSelectedCellRange({
                                  tableId: block.id,
                                  startRow: rowIndex,
                                  startCol: colIndex,
                                  endRow: rowIndex,
                                  endCol: colIndex,
                                });
                              }
                            }}
                            onKeyDown={(e) => handleCellKeyDown(e, rowIndex, colIndex)}
                            style={textStyle}
                          />
                        )}

                        {/* Interactive Column Resize Handle on Header Row */}
                        {!readOnly &&
                          isSelected &&
                          rowIndex === 0 &&
                          colIndex < block.columnWidths.length - 1 && (
                            <div
                              onMouseDown={(e) => handleStartColumnResize(e, colIndex)}
                              title="Drag to resize column width"
                              className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-indigo-500/60 transition-colors z-10"
                            />
                          )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Quick Add Row Footer on Hover/Selected */}
      {!readOnly && isSelected && (
        <div className="mt-1 flex items-center justify-end gap-2 no-print">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              addTableRow(block.id, block.rows.length - 1, 'below');
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Row</span>
          </button>
        </div>
      )}
    </div>
  );
}
