import React, { useRef, useEffect } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Plus,
  Image as ImageIcon,
  Scissors,
} from 'lucide-react';
import {
  DesignerBlock,
  DocumentTheme,
  getFontCss,
  TextStyle,
  BlockBoxStyle,
  SectionBlock,
  ColumnsBlock,
} from '@/types/customDesigner';
import { useCustomDesignerStore } from '@/stores/customDesignerStore';
import { createParagraphBlock } from '@/lib/customDesignerTemplates';
import TableBlockView from './TableBlockView';

interface BlockRendererProps {
  block: DesignerBlock;
  pageId: string;
  theme: DocumentTheme;
  readOnly?: boolean;
}

function AutoGrowText({
  value,
  onChange,
  style,
  placeholder,
  className = '',
}: {
  value: string;
  onChange: (val: string) => void;
  style: React.CSSProperties;
  placeholder?: string;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.style.height = `${Math.max(20, ref.current.scrollHeight)}px`;
    }
  }, [value, style.fontSize, style.lineHeight]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onPointerDown={(e) => e.stopPropagation()}
      placeholder={placeholder}
      style={style}
      className={`w-full bg-transparent resize-none overflow-hidden focus:outline-none block break-words ${className}`}
    />
  );
}

function toCssTextStyle(ts: TextStyle, theme: DocumentTheme): React.CSSProperties {
  return {
    fontFamily: getFontCss(ts.fontFamily || theme.fontFamily),
    fontSize: `${ts.fontSize}pt`,
    fontWeight: ts.bold || ts.fontWeight === 'bold' ? 700 : ts.fontWeight === 'semibold' ? 600 : 400,
    fontStyle: ts.italic ? 'italic' : 'normal',
    textDecoration: ts.underline ? 'underline' : 'none',
    color: ts.color || theme.bodyColor,
    textAlign: ts.align || 'left',
    lineHeight: ts.lineHeight || theme.lineHeight,
    letterSpacing: ts.letterSpacing ? `${ts.letterSpacing}px` : undefined,
  };
}

function toCssBoxStyle(box: BlockBoxStyle): React.CSSProperties {
  const widthPct = box.widthPercent && box.widthPercent < 100 ? `${box.widthPercent}%` : '100%';
  const marginH =
    box.blockAlign === 'center'
      ? 'auto'
      : box.blockAlign === 'right'
      ? '0 0 0 auto'
      : undefined;

  return {
    backgroundColor: box.backgroundColor || undefined,
    border:
      box.borderWidth && box.borderWidth > 0 && box.borderStyle !== 'none'
        ? `${box.borderWidth}px ${box.borderStyle || 'solid'} ${box.borderColor || '#cbd5e1'}`
        : undefined,
    borderRadius: box.borderRadius ? `${box.borderRadius}px` : undefined,
    paddingTop: box.paddingTop ? `${box.paddingTop}px` : undefined,
    paddingRight: box.paddingRight ? `${box.paddingRight}px` : undefined,
    paddingBottom: box.paddingBottom ? `${box.paddingBottom}px` : undefined,
    paddingLeft: box.paddingLeft ? `${box.paddingLeft}px` : undefined,
    marginTop: box.marginTop !== undefined ? `${box.marginTop}px` : undefined,
    marginBottom: box.marginBottom !== undefined ? `${box.marginBottom}px` : undefined,
    width: widthPct,
    minHeight: box.minHeightPx ? `${box.minHeightPx}px` : undefined,
    marginLeft: box.blockAlign === 'center' || box.blockAlign === 'right' ? 'auto' : undefined,
    marginRight: box.blockAlign === 'center' ? 'auto' : marginH === '0 0 0 auto' ? '0' : undefined,
  };
}

function DroppableColumnSlot({
  columnsBlock,
  colIndex,
  pageId,
  theme,
  readOnly,
}: {
  columnsBlock: ColumnsBlock;
  colIndex: number;
  pageId: string;
  theme: DocumentTheme;
  readOnly: boolean;
}) {
  const column = columnsBlock.columns[colIndex];
  const { insertBlock } = useCustomDesignerStore();
  const droppableId = `container:col:${pageId}:${columnsBlock.id}:${column.id}`;
  const { setNodeRef, isOver } = useDroppable({
    id: droppableId,
    disabled: readOnly,
  });

  const colStyle: React.CSSProperties = {
    backgroundColor: column.backgroundColor || undefined,
    border:
      column.borderWidth && column.borderWidth > 0
        ? `${column.borderWidth}px solid ${column.borderColor || '#cbd5e1'}`
        : !readOnly
        ? '1px dashed rgba(148, 163, 184, 0.4)'
        : undefined,
    padding: column.padding !== undefined ? `${column.padding}px` : readOnly ? '0px' : '6px',
    borderRadius: '4px',
    minHeight: readOnly ? undefined : '44px',
  };

  return (
    <div
      ref={setNodeRef}
      style={colStyle}
      className={`min-w-0 transition-colors ${
        !readOnly && isOver ? 'bg-indigo-50/60 ring-2 ring-indigo-400' : ''
      }`}
    >
      <SortableContext
        items={column.blocks.map((b) => b.id)}
        strategy={verticalListSortingStrategy}
      >
        {column.blocks.map((child) => (
          <DesignerBlockRenderer
            key={child.id}
            block={child}
            pageId={pageId}
            theme={theme}
            readOnly={readOnly}
          />
        ))}
      </SortableContext>

      {!readOnly && column.blocks.length === 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            insertBlock(createParagraphBlock('Column content...', theme), {
              pageId,
              columnsId: columnsBlock.id,
              columnId: column.id,
            });
          }}
          className="w-full py-3 text-[11px] text-slate-400 hover:text-indigo-600 flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Add block or drop here</span>
        </button>
      )}
    </div>
  );
}

function SectionChildrenSlot({
  section,
  pageId,
  theme,
  readOnly,
}: {
  section: SectionBlock;
  pageId: string;
  theme: DocumentTheme;
  readOnly: boolean;
}) {
  const { insertBlock } = useCustomDesignerStore();
  const droppableId = `container:sec:${pageId}:${section.id}`;
  const { setNodeRef, isOver } = useDroppable({
    id: droppableId,
    disabled: readOnly,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: `${section.sectionSpacing ?? 6}px`,
      }}
      className={`mt-1.5 min-h-[24px] rounded transition-colors ${
        !readOnly && isOver ? 'bg-indigo-50/50 ring-1 ring-indigo-400 p-1' : ''
      }`}
    >
      <SortableContext
        items={section.children.map((c) => c.id)}
        strategy={verticalListSortingStrategy}
      >
        {section.children.map((child) => (
          <DesignerBlockRenderer
            key={child.id}
            block={child}
            pageId={pageId}
            theme={theme}
            readOnly={readOnly}
          />
        ))}
      </SortableContext>

      {!readOnly && section.children.length === 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            insertBlock(createParagraphBlock('Section details...', theme), {
              pageId,
              sectionId: section.id,
            });
          }}
          className="w-full py-2 text-[11px] text-slate-400 hover:text-indigo-600 border border-dashed border-slate-200 rounded flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Add content or drag element into {section.title}</span>
        </button>
      )}
    </div>
  );
}

export default function DesignerBlockRenderer({
  block,
  pageId,
  theme,
  readOnly = false,
}: BlockRendererProps) {
  const {
    selectedBlockId,
    selectBlock,
    updateBlock,
    deleteBlock,
    duplicateBlock,
    toggleBlockHidden,
    moveBlockStep,
  } = useCustomDesignerStore();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: block.id,
    disabled: readOnly,
  });

  if (readOnly && block.hidden) {
    return null;
  }

  const isSelected = !readOnly && selectedBlockId === block.id;

  const wrapperStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : block.hidden ? 0.35 : 1,
    ...toCssBoxStyle(block.box),
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 480;
        let { width, height } = img;
        if (width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        updateBlock(block.id, (b) =>
          b.type === 'image' ? { ...b, src: dataUrl } : b
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const renderInner = () => {
    switch (block.type) {
      case 'heading': {
        const css = toCssTextStyle(block.textStyle, theme);
        if (readOnly) {
          return <div style={{ ...css, whiteSpace: 'pre-wrap' }}>{block.text}</div>;
        }
        return (
          <AutoGrowText
            value={block.text}
            onChange={(val) =>
              updateBlock(block.id, (b) => (b.type === 'heading' ? { ...b, text: val } : b))
            }
            style={css}
            placeholder="Heading..."
          />
        );
      }

      case 'paragraph':
      case 'text': {
        const css = toCssTextStyle(block.textStyle, theme);
        if (readOnly) {
          return <div style={{ ...css, whiteSpace: 'pre-wrap' }}>{block.text}</div>;
        }
        return (
          <AutoGrowText
            value={block.text}
            onChange={(val) =>
              updateBlock(block.id, (b) =>
                b.type === 'paragraph' || b.type === 'text' ? { ...b, text: val } : b
              )
            }
            style={css}
            placeholder={block.type === 'paragraph' ? 'Paragraph text...' : 'Text...'}
          />
        );
      }

      case 'bullet-list': {
        const css = toCssTextStyle(block.textStyle, theme);
        return (
          <ul className="space-y-1 pl-1" style={css}>
            {block.items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="select-none shrink-0 mt-0.5">{block.bulletChar || '•'}</span>
                {readOnly ? (
                  <span className="flex-1 whitespace-pre-wrap">{item}</span>
                ) : (
                  <div className="flex-1 flex items-start gap-1">
                    <AutoGrowText
                      value={item}
                      onChange={(val) =>
                        updateBlock(block.id, (b) => {
                          if (b.type !== 'bullet-list') return b;
                          const items = [...b.items];
                          items[idx] = val;
                          return { ...b, items };
                        })
                      }
                      style={{ ...css, textAlign: block.textStyle.align }}
                      placeholder="Bullet item..."
                    />
                    {isSelected && block.items.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateBlock(block.id, (b) =>
                            b.type === 'bullet-list'
                              ? { ...b, items: b.items.filter((_, i) => i !== idx) }
                              : b
                          );
                        }}
                        aria-label="Remove list item"
                        className="text-slate-400 hover:text-red-500 p-0.5 cursor-pointer no-print"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
            {!readOnly && isSelected && (
              <li className="pl-4 no-print">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateBlock(block.id, (b) =>
                      b.type === 'bullet-list' ? { ...b, items: [...b.items, ''] } : b
                    );
                  }}
                  className="text-[11px] text-indigo-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add bullet point</span>
                </button>
              </li>
            )}
          </ul>
        );
      }

      case 'numbered-list': {
        const css = toCssTextStyle(block.textStyle, theme);
        return (
          <ol className="space-y-1 pl-1" style={css}>
            {block.items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="select-none shrink-0 mt-0.5 tabular-nums">{idx + 1}.</span>
                {readOnly ? (
                  <span className="flex-1 whitespace-pre-wrap">{item}</span>
                ) : (
                  <div className="flex-1 flex items-start gap-1">
                    <AutoGrowText
                      value={item}
                      onChange={(val) =>
                        updateBlock(block.id, (b) => {
                          if (b.type !== 'numbered-list') return b;
                          const items = [...b.items];
                          items[idx] = val;
                          return { ...b, items };
                        })
                      }
                      style={{ ...css, textAlign: block.textStyle.align }}
                      placeholder="List item..."
                    />
                    {isSelected && block.items.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateBlock(block.id, (b) =>
                            b.type === 'numbered-list'
                              ? { ...b, items: b.items.filter((_, i) => i !== idx) }
                              : b
                          );
                        }}
                        aria-label="Remove numbered item"
                        className="text-slate-400 hover:text-red-500 p-0.5 cursor-pointer no-print"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
            {!readOnly && isSelected && (
              <li className="pl-5 no-print">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateBlock(block.id, (b) =>
                      b.type === 'numbered-list' ? { ...b, items: [...b.items, ''] } : b
                    );
                  }}
                  className="text-[11px] text-indigo-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add numbered item</span>
                </button>
              </li>
            )}
          </ol>
        );
      }

      case 'divider': {
        return (
          <div className="py-1 flex justify-center">
            <hr
              style={{
                width: `${block.widthPercent}%`,
                border: 'none',
                borderTop: `${block.thickness}px ${block.lineStyle} ${block.color}`,
              }}
            />
          </div>
        );
      }

      case 'spacer': {
        return (
          <div
            style={{ height: `${block.heightPx}px` }}
            className={
              !readOnly && isSelected
                ? 'border border-dashed border-indigo-300 bg-indigo-50/30 flex items-center justify-center text-[10px] text-indigo-500'
                : ''
            }
          >
            {!readOnly && isSelected ? `Spacer (${block.heightPx}px)` : null}
          </div>
        );
      }

      case 'page-break': {
        if (readOnly) {
          return <div className="page-break-marker" style={{ pageBreakBefore: 'always' }} />;
        }
        return (
          <div className="my-2 flex items-center gap-2 text-[11px] font-semibold text-indigo-600 select-none no-print">
            <div className="flex-1 border-t-2 border-dashed border-indigo-400" />
            <Scissors className="w-3.5 h-3.5" />
            <span>Page Break</span>
            <div className="flex-1 border-t-2 border-dashed border-indigo-400" />
          </div>
        );
      }

      case 'image': {
        const alignClass =
          block.align === 'center'
            ? 'justify-center'
            : block.align === 'right'
            ? 'justify-end'
            : 'justify-start';
        return (
          <div className={`flex ${alignClass}`}>
            {block.src ? (
              <img
                src={block.src}
                alt={block.alt || 'Resume image'}
                referrerPolicy="no-referrer"
                style={{
                  width: `${block.widthPx}px`,
                  height: block.heightPx ? `${block.heightPx}px` : 'auto',
                  borderRadius: `${block.borderRadius}px`,
                  objectFit: 'cover',
                }}
              />
            ) : readOnly ? null : (
              <label
                onClick={(e) => e.stopPropagation()}
                className="flex flex-col items-center justify-center gap-1.5 px-5 py-4 rounded-lg border-2 border-dashed border-slate-300 text-slate-500 hover:border-indigo-500 hover:text-indigo-600 cursor-pointer text-xs"
              >
                <ImageIcon className="w-5 h-5" />
                <span>Click to upload image</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadImage}
                  className="hidden"
                />
              </label>
            )}
          </div>
        );
      }

      case 'table': {
        return (
          <TableBlockView
            block={block}
            theme={theme}
            isSelected={isSelected}
            readOnly={readOnly}
          />
        );
      }

      case 'section': {
        const titleCss = toCssTextStyle(block.titleStyle, theme);
        const headerWrapperStyle: React.CSSProperties =
          block.headingStyle === 'filled'
            ? {
                backgroundColor: theme.primaryColor,
                color: '#ffffff',
                padding: '4px 8px',
                borderRadius: '3px',
              }
            : block.headingStyle === 'accent-bar'
            ? {
                borderBottom: `2px solid ${theme.accentColor}`,
                paddingBottom: '3px',
              }
            : block.headingStyle === 'underline'
            ? {
                borderBottom: `1px solid ${theme.primaryColor}`,
                paddingBottom: '2px',
              }
            : {};

        return (
          <div>
            <div style={headerWrapperStyle}>
              {readOnly ? (
                <div
                  style={{
                    ...titleCss,
                    color: block.headingStyle === 'filled' ? '#ffffff' : titleCss.color,
                    textTransform: 'uppercase',
                  }}
                >
                  {block.title}
                </div>
              ) : (
                <AutoGrowText
                  value={block.title}
                  onChange={(val) =>
                    updateBlock(block.id, (b) =>
                      b.type === 'section' ? { ...b, title: val } : b
                    )
                  }
                  style={{
                    ...titleCss,
                    color: block.headingStyle === 'filled' ? '#ffffff' : titleCss.color,
                    textTransform: 'uppercase',
                  }}
                  placeholder="SECTION TITLE"
                />
              )}
            </div>

            <SectionChildrenSlot
              section={block}
              pageId={pageId}
              theme={theme}
              readOnly={readOnly}
            />
          </div>
        );
      }

      case 'columns': {
        return (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: block.columnWidths.map((w) => `${w}fr`).join(' '),
              gap: `${block.gapPx}px`,
              alignItems: 'start',
            }}
          >
            {block.columns.map((col, idx) => (
              <DroppableColumnSlot
                key={col.id}
                columnsBlock={block}
                colIndex={idx}
                pageId={pageId}
                theme={theme}
                readOnly={readOnly}
              />
            ))}
          </div>
        );
      }
    }
  };

  if (readOnly) {
    return <div style={toCssBoxStyle(block.box)}>{renderInner()}</div>;
  }

  return (
    <div
      ref={setNodeRef}
      style={wrapperStyle}
      data-block-id={block.id}
      data-block-type={block.type}
      onClick={(e) => {
        e.stopPropagation();
        selectBlock(block.id, pageId);
      }}
      className={`group/block relative rounded transition-all ${
        isSelected
          ? 'ring-2 ring-indigo-500 ring-offset-1'
          : 'hover:ring-1 hover:ring-slate-300'
      }`}
    >
      {/* Floating Element Controls Bar */}
      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute -top-7 right-0 z-30 flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-indigo-600 text-white shadow-md text-[10px] font-semibold no-print"
        >
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder element"
            title="Drag to move"
            className="p-1 hover:bg-indigo-500 rounded cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span className="px-1 uppercase tracking-wide opacity-90 hidden sm:inline">
            {block.type}
          </span>
          <button
            type="button"
            onClick={() => moveBlockStep(block.id, 'up')}
            aria-label="Move element up"
            title="Move Up"
            className="p-1 hover:bg-indigo-500 rounded cursor-pointer"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => moveBlockStep(block.id, 'down')}
            aria-label="Move element down"
            title="Move Down"
            className="p-1 hover:bg-indigo-500 rounded cursor-pointer"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => duplicateBlock(block.id)}
            aria-label="Duplicate element"
            title="Duplicate"
            className="p-1 hover:bg-indigo-500 rounded cursor-pointer"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => toggleBlockHidden(block.id)}
            aria-label={block.hidden ? 'Show element' : 'Hide element'}
            title={block.hidden ? 'Show' : 'Hide'}
            className="p-1 hover:bg-indigo-500 rounded cursor-pointer"
          >
            {block.hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={() => deleteBlock(block.id)}
            aria-label="Delete element"
            title="Delete"
            className="p-1 hover:bg-red-500 rounded cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Subtle Left Drag Handle on Hover when not selected */}
      {!isSelected && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Drag element"
          onClick={(e) => e.stopPropagation()}
          className="absolute -left-5 top-1 opacity-0 group-hover/block:opacity-100 p-0.5 text-slate-400 hover:text-indigo-600 cursor-grab active:cursor-grabbing transition-opacity no-print"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
      )}

      {renderInner()}
    </div>
  );
}
