import { create } from 'zustand';
import {
  CellRange,
  CellStyle,
  ColumnsBlock,
  CustomDocument,
  DesignerBlock,
  DocumentTheme,
  PageSettings,
  SectionBlock,
  TableBlock,
  TableCell,
  TableRow,
  TableStyle,
} from '@/types/customDesigner';
import {
  createBlankCustomDocument,
  createDesignerId,
  createTableCell,
  DEFAULT_PAGE_SETTINGS,
  DEFAULT_THEME,
} from '@/lib/customDesignerTemplates';
import { api } from '@/lib/api';

export type SaveStatus = 'saved' | 'saving' | 'unsaved';

export interface BlockContainerTarget {
  pageId: string;
  sectionId?: string;
  columnsId?: string;
  columnId?: string;
}

interface CustomDesignerState {
  resumeId: string | null;
  document: CustomDocument;
  past: CustomDocument[];
  future: CustomDocument[];
  selectedBlockId: string | null;
  selectedPageId: string;
  selectedCellRange: CellRange | null;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  zoom: number;

  // Lifecycle
  loadDocument: (resumeId: string | null, doc: CustomDocument) => void;
  setTitle: (title: string) => void;
  setZoom: (zoom: number) => void;
  selectBlock: (blockId: string | null, pageId?: string) => void;
  selectPage: (pageId: string) => void;
  setSelectedCellRange: (range: CellRange | null) => void;

  // History
  undo: () => void;
  redo: () => void;

  // Save
  saveNow: () => Promise<boolean>;

  // Pages
  addPage: () => void;
  removePage: (pageId: string) => void;
  updatePageSettings: (patch: Partial<PageSettings>) => void;
  updateTheme: (patch: Partial<DocumentTheme>) => void;
  resetStyling: () => void;

  // Block tree operations
  insertBlock: (block: DesignerBlock, target?: BlockContainerTarget, index?: number) => void;
  updateBlock: (blockId: string, updater: (block: DesignerBlock) => DesignerBlock) => void;
  deleteBlock: (blockId: string) => void;
  duplicateBlock: (blockId: string) => void;
  toggleBlockHidden: (blockId: string) => void;
  moveBlockStep: (blockId: string, direction: 'up' | 'down') => void;
  moveBlockByDrag: (activeId: string, overId: string) => void;
  moveBlockToContainer: (blockId: string, target: BlockContainerTarget, index?: number) => void;

  // Advanced Table Operations
  addTableRow: (tableId: string, rowIndex: number, position: 'above' | 'below') => void;
  deleteTableRow: (tableId: string, rowIndex: number) => void;
  addTableColumn: (tableId: string, colIndex: number, position: 'before' | 'after') => void;
  deleteTableColumn: (tableId: string, colIndex: number) => void;
  updateTableCellContent: (tableId: string, rowIndex: number, colIndex: number, content: string) => void;
  updateTableCellStyle: (tableId: string, range: CellRange, stylePatch: Partial<CellStyle>) => void;
  mergeSelectedCells: (tableId: string, range: CellRange) => boolean;
  splitMergedCell: (tableId: string, rowIndex: number, colIndex: number) => boolean;
  setTableColumnWidth: (tableId: string, colIndex: number, widthPercent: number) => void;
  setTableRowHeight: (tableId: string, rowIndex: number, heightPx: number | undefined) => void;
  updateTableStyle: (tableId: string, patch: Partial<TableStyle>) => void;
}

const MAX_HISTORY = 40;
let autosaveTimer: ReturnType<typeof setTimeout> | null = null;

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

function cloneWithFreshIds(block: DesignerBlock): DesignerBlock {
  const copy = deepClone(block);
  copy.id = createDesignerId(copy.type.slice(0, 3));
  if (copy.type === 'section') {
    copy.children = copy.children.map((c) => cloneWithFreshIds(c));
  } else if (copy.type === 'columns') {
    copy.columns = copy.columns.map((col) => ({
      ...col,
      id: createDesignerId('col'),
      blocks: col.blocks.map((b) => cloneWithFreshIds(b)),
    }));
  } else if (copy.type === 'table') {
    const idMap = new Map<string, string>();
    copy.rows = copy.rows.map((r) => ({
      ...r,
      id: createDesignerId('row'),
      cells: r.cells.map((c) => {
        const nextId = createDesignerId('cell');
        idMap.set(c.id, nextId);
        return { ...c, id: nextId };
      }),
    }));
    copy.rows.forEach((r) => {
      r.cells.forEach((c) => {
        if (c.mergedInto && idMap.has(c.mergedInto)) {
          c.mergedInto = idMap.get(c.mergedInto);
        }
      });
    });
  }
  return copy;
}

// Recursive helpers for finding & mutating blocks across pages, sections, and columns
export function findBlockById(doc: CustomDocument, blockId: string): DesignerBlock | null {
  const searchList = (blocks: DesignerBlock[]): DesignerBlock | null => {
    for (const blk of blocks) {
      if (blk.id === blockId) return blk;
      if (blk.type === 'section') {
        const found = searchList(blk.children);
        if (found) return found;
      } else if (blk.type === 'columns') {
        for (const col of blk.columns) {
          const found = searchList(col.blocks);
          if (found) return found;
        }
      }
    }
    return null;
  };

  for (const page of doc.pages) {
    const found = searchList(page.blocks);
    if (found) return found;
  }
  return null;
}

function mapBlocksRecursive(
  blocks: DesignerBlock[],
  fn: (blk: DesignerBlock) => DesignerBlock
): DesignerBlock[] {
  return blocks.map((blk) => {
    let next = blk;
    if (blk.type === 'section') {
      next = { ...blk, children: mapBlocksRecursive(blk.children, fn) };
    } else if (blk.type === 'columns') {
      next = {
        ...blk,
        columns: blk.columns.map((col) => ({
          ...col,
          blocks: mapBlocksRecursive(col.blocks, fn),
        })),
      };
    }
    return fn(next);
  });
}

function removeBlockRecursive(
  blocks: DesignerBlock[],
  blockId: string
): { blocks: DesignerBlock[]; removed: DesignerBlock | null } {
  let removed: DesignerBlock | null = null;
  const next: DesignerBlock[] = [];

  for (const blk of blocks) {
    if (blk.id === blockId) {
      removed = blk;
      continue;
    }
    if (blk.type === 'section') {
      const res = removeBlockRecursive(blk.children, blockId);
      if (res.removed) removed = res.removed;
      next.push({ ...blk, children: res.blocks });
    } else if (blk.type === 'columns') {
      const cols = blk.columns.map((col) => {
        const res = removeBlockRecursive(col.blocks, blockId);
        if (res.removed) removed = res.removed;
        return { ...col, blocks: res.blocks };
      });
      next.push({ ...blk, columns: cols });
    } else {
      next.push(blk);
    }
  }

  return { blocks: next, removed };
}

function insertIntoList(list: DesignerBlock[], block: DesignerBlock, index?: number): DesignerBlock[] {
  const copy = [...list];
  if (index === undefined || index < 0 || index >= copy.length) {
    copy.push(block);
  } else {
    copy.splice(index, 0, block);
  }
  return copy;
}

function findBlockLocation(
  doc: CustomDocument,
  blockId: string
): { target: BlockContainerTarget; index: number } | null {
  for (const page of doc.pages) {
    const topIdx = page.blocks.findIndex((b) => b.id === blockId);
    if (topIdx >= 0) {
      return { target: { pageId: page.id }, index: topIdx };
    }

    const searchNested = (
      blocks: DesignerBlock[],
      currentTarget: BlockContainerTarget
    ): { target: BlockContainerTarget; index: number } | null => {
      for (const blk of blocks) {
        if (blk.type === 'section') {
          const idx = blk.children.findIndex((c) => c.id === blockId);
          if (idx >= 0) {
            return {
              target: { ...currentTarget, sectionId: blk.id },
              index: idx,
            };
          }
          const deep = searchNested(blk.children, {
            ...currentTarget,
            sectionId: blk.id,
          });
          if (deep) return deep;
        } else if (blk.type === 'columns') {
          for (const col of blk.columns) {
            const idx = col.blocks.findIndex((c) => c.id === blockId);
            if (idx >= 0) {
              return {
                target: { ...currentTarget, columnsId: blk.id, columnId: col.id },
                index: idx,
              };
            }
            const deep = searchNested(col.blocks, {
              ...currentTarget,
              columnsId: blk.id,
              columnId: col.id,
            });
            if (deep) return deep;
          }
        }
      }
      return null;
    };

    const nested = searchNested(page.blocks, { pageId: page.id });
    if (nested) return nested;
  }
  return null;
}

function insertBlockAtTarget(
  doc: CustomDocument,
  block: DesignerBlock,
  target: BlockContainerTarget,
  index?: number
): CustomDocument {
  const nextDoc = deepClone(doc);
  const page = nextDoc.pages.find((p) => p.id === target.pageId) || nextDoc.pages[0];
  if (!page) return nextDoc;

  if (!target.sectionId && !target.columnsId) {
    page.blocks = insertIntoList(page.blocks, block, index);
    return nextDoc;
  }

  let inserted = false;
  const walk = (blocks: DesignerBlock[]): DesignerBlock[] =>
    blocks.map((blk) => {
      if (target.columnsId && target.columnId && blk.id === target.columnsId && blk.type === 'columns') {
        inserted = true;
        return {
          ...blk,
          columns: blk.columns.map((col) =>
            col.id === target.columnId
              ? { ...col, blocks: insertIntoList(col.blocks, block, index) }
              : col
          ),
        };
      }
      if (target.sectionId && !target.columnsId && blk.id === target.sectionId && blk.type === 'section') {
        inserted = true;
        return {
          ...blk,
          children: insertIntoList(blk.children, block, index),
        };
      }
      if (blk.type === 'section') {
        return { ...blk, children: walk(blk.children) };
      }
      if (blk.type === 'columns') {
        return {
          ...blk,
          columns: blk.columns.map((c) => ({ ...c, blocks: walk(c.blocks) })),
        };
      }
      return blk;
    });

  page.blocks = walk(page.blocks);
  if (!inserted) {
    page.blocks = insertIntoList(page.blocks, block, index);
  }
  return nextDoc;
}

function normalizeColumnWidths(widths: number[]): number[] {
  const sum = widths.reduce((a, b) => a + b, 0);
  if (sum <= 0) {
    const even = Number((100 / Math.max(1, widths.length)).toFixed(2));
    return widths.map(() => even);
  }
  return widths.map((w) => Number(((w / sum) * 100).toFixed(2)));
}

const initialDoc = createBlankCustomDocument('Custom Resume');

export const useCustomDesignerStore = create<CustomDesignerState>()((set, get) => {
  const scheduleAutosave = () => {
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      get().saveNow();
    }, 900);
  };

  const commitDocument = (nextDoc: CustomDocument, pushHistory = true) => {
    const current = get().document;
    const stampedDoc: CustomDocument = {
      ...nextDoc,
      updatedAt: new Date().toISOString(),
    };

    set((state) => ({
      document: stampedDoc,
      past: pushHistory
        ? [...state.past.slice(-(MAX_HISTORY - 1)), deepClone(current)]
        : state.past,
      future: pushHistory ? [] : state.future,
      saveStatus: 'unsaved',
    }));

    if (get().resumeId) {
      scheduleAutosave();
    }
  };

  return {
    resumeId: null,
    document: initialDoc,
    past: [],
    future: [],
    selectedBlockId: null,
    selectedPageId: initialDoc.pages[0].id,
    selectedCellRange: null,
    saveStatus: 'saved',
    lastSavedAt: null,
    zoom: 0.9,

    loadDocument: (resumeId, doc) => {
      if (autosaveTimer) clearTimeout(autosaveTimer);
      const safeDoc = deepClone(doc);
      if (!safeDoc.pages || safeDoc.pages.length === 0) {
        safeDoc.pages = [{ id: createDesignerId('page'), blocks: [] }];
      }
      set({
        resumeId,
        document: safeDoc,
        past: [],
        future: [],
        selectedBlockId: null,
        selectedPageId: safeDoc.pages[0].id,
        selectedCellRange: null,
        saveStatus: 'saved',
        lastSavedAt: safeDoc.updatedAt || new Date().toISOString(),
      });
    },

    setTitle: (title) => {
      const nextDoc = { ...get().document, title };
      commitDocument(nextDoc, false);
    },

    setZoom: (zoom) => {
      set({ zoom: Math.max(0.45, Math.min(1.5, Number(zoom.toFixed(2)))) });
    },

    selectBlock: (blockId, pageId) => {
      set((state) => ({
        selectedBlockId: blockId,
        selectedPageId: pageId || state.selectedPageId,
        selectedCellRange:
          state.selectedCellRange && state.selectedCellRange.tableId === blockId
            ? state.selectedCellRange
            : null,
      }));
    },

    selectPage: (pageId) => {
      set({ selectedPageId: pageId });
    },

    setSelectedCellRange: (range) => {
      set({
        selectedCellRange: range,
        ...(range ? { selectedBlockId: range.tableId } : {}),
      });
    },

    undo: () => {
      const { past, document, future } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      set({
        document: previous,
        past: past.slice(0, -1),
        future: [deepClone(document), ...future].slice(0, MAX_HISTORY),
        saveStatus: 'unsaved',
      });
      if (get().resumeId) scheduleAutosave();
    },

    redo: () => {
      const { past, document, future } = get();
      if (future.length === 0) return;
      const next = future[0];
      set({
        document: next,
        past: [...past, deepClone(document)].slice(-MAX_HISTORY),
        future: future.slice(1),
        saveStatus: 'unsaved',
      });
      if (get().resumeId) scheduleAutosave();
    },

    saveNow: async () => {
      if (autosaveTimer) {
        clearTimeout(autosaveTimer);
        autosaveTimer = null;
      }
      const { resumeId, document } = get();
      set({ saveStatus: 'saving' });

      try {
        if (!resumeId) {
          const created = await api.resumes.create({
            title: document.title || 'Custom Resume',
            selectedTemplate: 'frontend',
            editorMode: 'custom',
            customDocument: document,
          });
          if (created.success && created.resume) {
            set({
              resumeId: created.resume._id,
              saveStatus: 'saved',
              lastSavedAt: new Date().toISOString(),
            });
            return true;
          }
          set({ saveStatus: 'unsaved' });
          return false;
        }

        const updated = await api.resumes.update(resumeId, {
          title: document.title || 'Custom Resume',
          editorMode: 'custom',
          customDocument: document,
        });

        if (updated.success) {
          set({
            saveStatus: 'saved',
            lastSavedAt: new Date().toISOString(),
          });
          return true;
        }
        set({ saveStatus: 'unsaved' });
        return false;
      } catch (err) {
        console.error('[CustomDesigner] Save failed:', err);
        set({ saveStatus: 'unsaved' });
        return false;
      }
    },

    addPage: () => {
      const doc = deepClone(get().document);
      const newPage = { id: createDesignerId('page'), blocks: [] };
      doc.pages.push(newPage);
      commitDocument(doc);
      set({ selectedPageId: newPage.id, selectedBlockId: null });
    },

    removePage: (pageId) => {
      const doc = deepClone(get().document);
      if (doc.pages.length <= 1) return;
      doc.pages = doc.pages.filter((p) => p.id !== pageId);
      commitDocument(doc);
      set({
        selectedPageId: doc.pages[0].id,
        selectedBlockId: null,
      });
    },

    updatePageSettings: (patch) => {
      const doc = deepClone(get().document);
      doc.pageSettings = { ...doc.pageSettings, ...patch };
      commitDocument(doc);
    },

    updateTheme: (patch) => {
      const doc = deepClone(get().document);
      doc.theme = { ...doc.theme, ...patch };
      if (patch.backgroundColor) {
        doc.pageSettings.backgroundColor = patch.backgroundColor;
      }
      // Cascade font & base colors softly to blocks that match prior theme defaults
      const prevTheme = get().document.theme;
      doc.pages = doc.pages.map((page) => ({
        ...page,
        blocks: mapBlocksRecursive(page.blocks, (blk) => {
          if (blk.type === 'heading' || blk.type === 'paragraph' || blk.type === 'text' || blk.type === 'bullet-list' || blk.type === 'numbered-list') {
            const ts = { ...blk.textStyle };
            if (patch.fontFamily) ts.fontFamily = patch.fontFamily;
            if (patch.lineHeight && blk.type !== 'heading') ts.lineHeight = patch.lineHeight;
            if (patch.headingColor && blk.type === 'heading' && ts.color === prevTheme.headingColor) {
              ts.color = patch.headingColor;
            }
            if (patch.bodyColor && blk.type !== 'heading' && ts.color === prevTheme.bodyColor) {
              ts.color = patch.bodyColor;
            }
            return { ...blk, textStyle: ts };
          }
          if (blk.type === 'section') {
            const ts = { ...blk.titleStyle };
            if (patch.fontFamily) ts.fontFamily = patch.fontFamily;
            if (patch.headingColor) ts.color = patch.headingColor;
            return { ...blk, titleStyle: ts };
          }
          if (blk.type === 'divider' && patch.primaryColor) {
            return { ...blk, color: patch.primaryColor };
          }
          if (blk.type === 'table') {
            const nextStyle = { ...blk.tableStyle };
            if (patch.headingColor) nextStyle.headerTextColor = patch.headingColor;
            if (patch.bodyColor) nextStyle.textColor = patch.bodyColor;
            return { ...blk, tableStyle: nextStyle };
          }
          return blk;
        }),
      }));
      commitDocument(doc);
    },

    resetStyling: () => {
      const doc = deepClone(get().document);
      doc.theme = { ...DEFAULT_THEME };
      doc.pageSettings = { ...DEFAULT_PAGE_SETTINGS };
      doc.pages = doc.pages.map((p) => ({
        ...p,
        blocks: mapBlocksRecursive(p.blocks, (blk) => {
          if (blk.type === 'heading') {
            return {
              ...blk,
              textStyle: { ...blk.textStyle, fontFamily: DEFAULT_THEME.fontFamily, color: DEFAULT_THEME.headingColor },
            };
          }
          if (blk.type === 'paragraph' || blk.type === 'text' || blk.type === 'bullet-list' || blk.type === 'numbered-list') {
            return {
              ...blk,
              textStyle: {
                ...blk.textStyle,
                fontFamily: DEFAULT_THEME.fontFamily,
                color: DEFAULT_THEME.bodyColor,
                lineHeight: DEFAULT_THEME.lineHeight,
              },
            };
          }
          if (blk.type === 'section') {
            return {
              ...blk,
              titleStyle: { ...blk.titleStyle, fontFamily: DEFAULT_THEME.fontFamily, color: DEFAULT_THEME.headingColor },
              box: { ...blk.box, backgroundColor: '', borderWidth: 0 },
            };
          }
          return blk;
        }),
      }));
      commitDocument(doc);
    },

    insertBlock: (block, target, index) => {
      const state = get();
      let resolvedTarget: BlockContainerTarget = target || {
        pageId: state.selectedPageId || state.document.pages[0].id,
      };

      // If user selected a section and didn't specify a target, insert child inside that section (unless inserting a section/page-break)
      if (!target && state.selectedBlockId && block.type !== 'section' && block.type !== 'page-break') {
        const selected = findBlockById(state.document, state.selectedBlockId);
        if (selected && selected.type === 'section') {
          resolvedTarget = {
            pageId: state.selectedPageId || state.document.pages[0].id,
            sectionId: selected.id,
          };
        }
      }

      const nextDoc = insertBlockAtTarget(state.document, block, resolvedTarget, index);
      commitDocument(nextDoc);
      set({
        selectedBlockId: block.id,
        selectedPageId: resolvedTarget.pageId,
        selectedCellRange:
          block.type === 'table'
            ? { tableId: block.id, startRow: 0, startCol: 0, endRow: 0, endCol: 0 }
            : null,
      });
    },

    updateBlock: (blockId, updater) => {
      const doc = deepClone(get().document);
      doc.pages = doc.pages.map((page) => ({
        ...page,
        blocks: mapBlocksRecursive(page.blocks, (blk) =>
          blk.id === blockId ? updater(blk) : blk
        ),
      }));
      commitDocument(doc);
    },

    deleteBlock: (blockId) => {
      const doc = deepClone(get().document);
      doc.pages = doc.pages.map((page) => ({
        ...page,
        blocks: removeBlockRecursive(page.blocks, blockId).blocks,
      }));
      commitDocument(doc);
      set((state) => ({
        selectedBlockId: state.selectedBlockId === blockId ? null : state.selectedBlockId,
        selectedCellRange:
          state.selectedCellRange?.tableId === blockId ? null : state.selectedCellRange,
      }));
    },

    duplicateBlock: (blockId) => {
      const doc = get().document;
      const found = findBlockById(doc, blockId);
      const loc = findBlockLocation(doc, blockId);
      if (!found || !loc) return;
      const cloned = cloneWithFreshIds(found);
      const nextDoc = insertBlockAtTarget(doc, cloned, loc.target, loc.index + 1);
      commitDocument(nextDoc);
      set({ selectedBlockId: cloned.id });
    },

    toggleBlockHidden: (blockId) => {
      get().updateBlock(blockId, (blk) => ({ ...blk, hidden: !blk.hidden }));
    },

    moveBlockStep: (blockId, direction) => {
      const doc = deepClone(get().document);
      const loc = findBlockLocation(doc, blockId);
      if (!loc) return;

      const delta = direction === 'up' ? -1 : 1;
      const nextIndex = loc.index + delta;
      if (nextIndex < 0) return;

      let moved: DesignerBlock | null = null;
      doc.pages = doc.pages.map((page) => {
        const res = removeBlockRecursive(page.blocks, blockId);
        if (res.removed) moved = res.removed;
        return { ...page, blocks: res.blocks };
      });

      if (!moved) return;
      const inserted = insertBlockAtTarget(doc, moved, loc.target, nextIndex);
      commitDocument(inserted);
    },

    moveBlockByDrag: (activeId, overId) => {
      if (activeId === overId) return;
      const doc = deepClone(get().document);
      const overLoc = findBlockLocation(doc, overId);
      if (!overLoc) return;

      // Prevent dropping a parent section/columns into its own descendant
      const activeBlock = findBlockById(doc, activeId);
      if (!activeBlock) return;
      if (
        (activeBlock.type === 'section' || activeBlock.type === 'columns') &&
        findBlockById({ ...doc, pages: [{ id: 'tmp', blocks: [activeBlock] }] }, overId)
      ) {
        return;
      }

      let removed: DesignerBlock | null = null;
      doc.pages = doc.pages.map((page) => {
        const res = removeBlockRecursive(page.blocks, activeId);
        if (res.removed) removed = res.removed;
        return { ...page, blocks: res.blocks };
      });
      if (!removed) return;

      const updated = insertBlockAtTarget(doc, removed, overLoc.target, overLoc.index);
      commitDocument(updated);
    },

    moveBlockToContainer: (blockId, target, index) => {
      const doc = deepClone(get().document);
      const activeBlock = findBlockById(doc, blockId);
      if (!activeBlock) return;

      // Prevent self-nesting
      if (target.sectionId === blockId || target.columnsId === blockId) return;

      let removed: DesignerBlock | null = null;
      doc.pages = doc.pages.map((page) => {
        const res = removeBlockRecursive(page.blocks, blockId);
        if (res.removed) removed = res.removed;
        return { ...page, blocks: res.blocks };
      });
      if (!removed) return;

      const updated = insertBlockAtTarget(doc, removed, target, index);
      commitDocument(updated);
      set({ selectedBlockId: blockId, selectedPageId: target.pageId });
    },

    // ─── Advanced Table Operations ──────────────────────────────────────────

    addTableRow: (tableId, rowIndex, position) => {
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table') return blk;
        const colCount = blk.columnWidths.length || blk.rows[0]?.cells.length || 3;
        const insertAt = position === 'above' ? Math.max(0, rowIndex) : rowIndex + 1;
        const newRow: TableRow = {
          id: createDesignerId('row'),
          isHeader: false,
          cells: Array.from({ length: colCount }, () => createTableCell('', false)),
        };
        const rows = [...blk.rows];
        rows.splice(insertAt, 0, newRow);
        return { ...blk, rows };
      });
    },

    deleteTableRow: (tableId, rowIndex) => {
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table' || blk.rows.length <= 1) return blk;
        const rows = deepClone(blk.rows);
        const removedRow = rows[rowIndex];
        if (!removedRow) return blk;

        // Clean up any merged cells referencing deleted row or spanning across it
        const deletedIds = new Set(removedRow.cells.map((c) => c.id));
        rows.splice(rowIndex, 1);

        for (let r = 0; r < rows.length; r++) {
          for (let c = 0; c < rows[r].cells.length; c++) {
            const cell = rows[r].cells[c];
            if (cell.mergedInto && deletedIds.has(cell.mergedInto)) {
              cell.mergedInto = undefined;
              cell.rowSpan = 1;
              cell.colSpan = 1;
            }
            if (r < rowIndex && r + cell.rowSpan > rowIndex) {
              cell.rowSpan = Math.max(1, cell.rowSpan - 1);
            }
          }
        }
        return { ...blk, rows };
      });
    },

    addTableColumn: (tableId, colIndex, position) => {
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table') return blk;
        const insertAt = position === 'before' ? Math.max(0, colIndex) : colIndex + 1;
        const rows = blk.rows.map((row) => {
          const nextCells = [...row.cells];
          nextCells.splice(
            insertAt,
            0,
            createTableCell(row.isHeader ? 'Header' : '', Boolean(row.isHeader))
          );
          return { ...row, cells: nextCells };
        });

        const nextWidths = [...blk.columnWidths];
        const avgWidth = Number((100 / (nextWidths.length + 1)).toFixed(2));
        nextWidths.splice(insertAt, 0, avgWidth);

        return {
          ...blk,
          rows,
          columnWidths: normalizeColumnWidths(nextWidths),
        };
      });
    },

    deleteTableColumn: (tableId, colIndex) => {
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table' || blk.columnWidths.length <= 1) return blk;
        const rows = deepClone(blk.rows);
        const deletedIds = new Set<string>();

        rows.forEach((row) => {
          const target = row.cells[colIndex];
          if (target) deletedIds.add(target.id);
        });

        rows.forEach((row) => {
          for (let c = 0; c < row.cells.length; c++) {
            const cell = row.cells[c];
            if (c < colIndex && c + cell.colSpan > colIndex) {
              cell.colSpan = Math.max(1, cell.colSpan - 1);
            }
            if (cell.mergedInto && deletedIds.has(cell.mergedInto)) {
              cell.mergedInto = undefined;
              cell.rowSpan = 1;
              cell.colSpan = 1;
            }
          }
          row.cells.splice(colIndex, 1);
        });

        const nextWidths = [...blk.columnWidths];
        nextWidths.splice(colIndex, 1);

        return {
          ...blk,
          rows,
          columnWidths: normalizeColumnWidths(nextWidths),
        };
      });
    },

    updateTableCellContent: (tableId, rowIndex, colIndex, content) => {
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table') return blk;
        const rows = [...blk.rows];
        const targetRow = rows[rowIndex];
        if (!targetRow || !targetRow.cells[colIndex]) return blk;
        const cells = [...targetRow.cells];
        cells[colIndex] = { ...cells[colIndex], content };
        rows[rowIndex] = { ...targetRow, cells };
        return { ...blk, rows };
      });
    },

    updateTableCellStyle: (tableId, range, stylePatch) => {
      const rMin = Math.min(range.startRow, range.endRow);
      const rMax = Math.max(range.startRow, range.endRow);
      const cMin = Math.min(range.startCol, range.endCol);
      const cMax = Math.max(range.startCol, range.endCol);

      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table') return blk;
        const rows = blk.rows.map((row, rIdx) => {
          if (rIdx < rMin || rIdx > rMax) return row;
          return {
            ...row,
            cells: row.cells.map((cell, cIdx) => {
              if (cIdx < cMin || cIdx > cMax) return cell;
              return { ...cell, style: { ...cell.style, ...stylePatch } };
            }),
          };
        });
        return { ...blk, rows };
      });
    },

    mergeSelectedCells: (tableId, range) => {
      const rMin = Math.min(range.startRow, range.endRow);
      const rMax = Math.max(range.startRow, range.endRow);
      const cMin = Math.min(range.startCol, range.endCol);
      const cMax = Math.max(range.startCol, range.endCol);
      if (rMin === rMax && cMin === cMax) return false;

      let merged = false;
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table') return blk;
        const rows = deepClone(blk.rows);
        if (!rows[rMin]?.cells[cMin]) return blk;

        // First expand selection if any touched cell is already merged
        const master = rows[rMin].cells[cMin];
        const combinedTexts: string[] = [];

        for (let r = rMin; r <= rMax; r++) {
          for (let c = cMin; c <= cMax; c++) {
            const cell = rows[r]?.cells[c];
            if (!cell) continue;
            if (!cell.mergedInto && cell.content.trim()) {
              combinedTexts.push(cell.content.trim());
            }
            if (r === rMin && c === cMin) continue;
            cell.mergedInto = master.id;
            cell.rowSpan = 1;
            cell.colSpan = 1;
            cell.content = '';
          }
        }

        master.mergedInto = undefined;
        master.rowSpan = rMax - rMin + 1;
        master.colSpan = cMax - cMin + 1;
        master.content = combinedTexts.join(' ');
        merged = true;
        return { ...blk, rows };
      });

      if (merged) {
        set({
          selectedCellRange: {
            tableId,
            startRow: rMin,
            startCol: cMin,
            endRow: rMin,
            endCol: cMin,
          },
        });
      }
      return merged;
    },

    splitMergedCell: (tableId, rowIndex, colIndex) => {
      let didSplit = false;
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table') return blk;
        const rows = deepClone(blk.rows);
        const master = rows[rowIndex]?.cells[colIndex];
        if (!master || (master.rowSpan <= 1 && master.colSpan <= 1)) return blk;

        const masterId = master.id;
        master.rowSpan = 1;
        master.colSpan = 1;

        for (let r = 0; r < rows.length; r++) {
          for (let c = 0; c < rows[r].cells.length; c++) {
            if (rows[r].cells[c].mergedInto === masterId) {
              rows[r].cells[c].mergedInto = undefined;
              rows[r].cells[c].rowSpan = 1;
              rows[r].cells[c].colSpan = 1;
            }
          }
        }
        didSplit = true;
        return { ...blk, rows };
      });
      return didSplit;
    },

    setTableColumnWidth: (tableId, colIndex, widthPercent) => {
      const clamped = Math.max(8, Math.min(85, widthPercent));
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table' || colIndex < 0 || colIndex >= blk.columnWidths.length) {
          return blk;
        }
        const widths = [...blk.columnWidths];
        if (widths.length === 1) {
          widths[0] = 100;
          return { ...blk, columnWidths: widths };
        }
        const remainingTarget = 100 - clamped;
        const otherSum = widths.reduce((sum, w, idx) => (idx === colIndex ? sum : sum + w), 0);

        const next = widths.map((w, idx) => {
          if (idx === colIndex) return Number(clamped.toFixed(2));
          if (otherSum <= 0) return Number((remainingTarget / (widths.length - 1)).toFixed(2));
          return Number(((w / otherSum) * remainingTarget).toFixed(2));
        });
        return { ...blk, columnWidths: normalizeColumnWidths(next) };
      });
    },

    setTableRowHeight: (tableId, rowIndex, heightPx) => {
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table' || !blk.rows[rowIndex]) return blk;
        const rows = [...blk.rows];
        rows[rowIndex] = { ...rows[rowIndex], height: heightPx };
        return { ...blk, rows };
      });
    },

    updateTableStyle: (tableId, patch) => {
      get().updateBlock(tableId, (blk) => {
        if (blk.type !== 'table') return blk;
        return { ...blk, tableStyle: { ...blk.tableStyle, ...patch } };
      });
    },
  };
});

export type { SectionBlock, ColumnsBlock, TableBlock, TableCell };
