import React, { useRef, useState, useEffect } from 'react';
import { CustomDocument, getFontCss } from '@/types/customDesigner';
import DesignerBlockRenderer from './DesignerBlockRenderer';

interface CustomDocumentMiniPreviewProps {
  document: CustomDocument;
  tagLabel?: string;
}

export default function CustomDocumentMiniPreview({
  document: doc,
  tagLabel = 'Custom Design',
}: CustomDocumentMiniPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.24);

  const isLandscape = doc.pageSettings.orientation === 'landscape';
  const baseWidthPx = isLandscape ? 1123 : 794;
  const baseHeightPx = isLandscape ? 794 : 1123;

  useEffect(() => {
    if (!containerRef.current) return;
    const updateScale = () => {
      if (containerRef.current && containerRef.current.clientWidth > 0) {
        setScale(containerRef.current.clientWidth / baseWidthPx);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [baseWidthPx]);

  const firstPage = doc.pages[0];
  const ps = doc.pageSettings;
  // Convert mm to px at 96dpi (1mm ≈ 3.7795px)
  const mmToPx = (mm: number) => `${Math.round(mm * 3.78)}px`;

  return (
    <div
      ref={containerRef}
      className={`w-full ${
        isLandscape ? 'aspect-[297/210]' : 'aspect-[210/297]'
      } bg-white border border-gray-200 dark:border-gray-700 rounded-sm shadow-xs relative overflow-hidden select-none`}
    >
      <div
        style={{
          width: `${baseWidthPx}px`,
          minHeight: `${baseHeightPx}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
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
        {firstPage && firstPage.blocks.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${ps.sectionSpacing}px` }}>
            {firstPage.blocks.map((block) => (
              <DesignerBlockRenderer
                key={block.id}
                block={block}
                pageId={firstPage.id}
                theme={doc.theme}
                readOnly
              />
            ))}
          </div>
        ) : (
          <div className="h-[900px] flex items-center justify-center text-slate-400 text-2xl">
            Blank Canvas
          </div>
        )}
      </div>

      <div className="absolute bottom-1 right-1.5 z-10 pointer-events-none">
        <span className="text-[7.5px] font-semibold bg-indigo-700/90 text-white px-1.5 py-0.5 rounded shadow-xs tracking-wide">
          {tagLabel}
        </span>
      </div>
    </div>
  );
}
