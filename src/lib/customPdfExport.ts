import type jsPDF from 'jspdf';
import {
  CustomDocument,
  DesignerBlock,
  DesignerFontFamily,
  TableBlock,
  TableRow,
  TextStyle,
} from '@/types/customDesigner';

const PX_TO_MM = 0.264583;
const PT_TO_MM = 0.352778;

function hexToRgb(hex?: string, fallback: [number, number, number] = [17, 24, 39]): [number, number, number] {
  if (!hex) return fallback;
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  } else if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return fallback;
}

function mapFontFamily(font?: DesignerFontFamily): 'times' | 'helvetica' | 'courier' {
  switch (font) {
    case 'Arial':
    case 'Helvetica':
      return 'helvetica';
    case 'Courier New':
      return 'courier';
    case 'Georgia':
    case 'Times New Roman':
    default:
      return 'times';
  }
}

function resolveFontStyle(bold?: boolean, italic?: boolean): 'normal' | 'bold' | 'italic' | 'bolditalic' {
  if (bold && italic) return 'bolditalic';
  if (bold) return 'bold';
  if (italic) return 'italic';
  return 'normal';
}

/**
 * Generates an accurate, selectable-text A4 vector PDF directly from the structured CustomDocument model.
 * Preserves typography, colors, columns, multi-page breaks, images, borders, merged table cells,
 * automatic row height expansion, orphan-row protection, and repeated header rows on page breaks.
 */
export async function buildCustomDocumentPDF(doc: CustomDocument): Promise<jsPDF> {
  const { default: JsPDF } = await import('jspdf');
  const ps = doc.pageSettings;
  const theme = doc.theme;
  const isLandscape = ps.orientation === 'landscape';

  const pdf = new JsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = isLandscape ? 297 : 210;
  const pageHeight = isLandscape ? 210 : 297;
  const marginTop = ps.marginTop;
  const marginRight = ps.marginRight;
  const marginBottom = ps.marginBottom;
  const marginLeft = ps.marginLeft;
  const contentWidth = pageWidth - marginLeft - marginRight;
  const maxY = pageHeight - marginBottom;

  const decorateCurrentPage = () => {
    const bg = ps.backgroundColor || '#ffffff';
    if (bg.toLowerCase() !== '#ffffff' && bg.toLowerCase() !== '#fff') {
      const [r, g, b] = hexToRgb(bg, [255, 255, 255]);
      pdf.setFillColor(r, g, b);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    }
    if (ps.borderEnabled && ps.borderWidth > 0) {
      const [r, g, b] = hexToRgb(ps.borderColor, [203, 213, 225]);
      pdf.setDrawColor(r, g, b);
      pdf.setLineWidth(Math.max(0.2, ps.borderWidth * PX_TO_MM));
      pdf.rect(4, 4, pageWidth - 8, pageHeight - 8, 'S');
    }
  };

  decorateCurrentPage();

  const addNewPdfPage = (): number => {
    pdf.addPage();
    decorateCurrentPage();
    return marginTop;
  };

  const renderTextLines = (
    text: string,
    ts: TextStyle,
    x: number,
    width: number,
    startY: number,
    allowPageBreak = true,
    overrideColor?: string
  ): number => {
    const fontName = mapFontFamily(ts.fontFamily || theme.fontFamily);
    const fontStyle = resolveFontStyle(ts.bold || ts.fontWeight === 'bold', ts.italic);
    const fontSize = ts.fontSize || theme.baseFontSize;
    const lineHeightMm = fontSize * PT_TO_MM * (ts.lineHeight || theme.lineHeight || 1.4);
    const [r, g, b] = hexToRgb(overrideColor || ts.color || theme.bodyColor);

    pdf.setFont(fontName, fontStyle);
    pdf.setFontSize(fontSize);
    pdf.setTextColor(r, g, b);

    const paragraphs = (text || '').split('\n');
    let y = startY;

    for (const para of paragraphs) {
      const wrapped: string[] =
        para.trim().length === 0
          ? ['']
          : (pdf.splitTextToSize(para, Math.max(10, width)) as string[]);

      for (const line of wrapped) {
        if (allowPageBreak && y + lineHeightMm > maxY) {
          y = addNewPdfPage();
          pdf.setFont(fontName, fontStyle);
          pdf.setFontSize(fontSize);
          pdf.setTextColor(r, g, b);
        }

        const baselineY = y + fontSize * PT_TO_MM * 0.85;
        let textX = x;
        let alignOpt: 'left' | 'center' | 'right' | 'justify' = 'left';

        if (ts.align === 'center') {
          textX = x + width / 2;
          alignOpt = 'center';
        } else if (ts.align === 'right') {
          textX = x + width;
          alignOpt = 'right';
        } else if (ts.align === 'justify') {
          alignOpt = 'justify';
        }

        if (line.length > 0) {
          pdf.text(line, textX, baselineY, {
            align: alignOpt,
            maxWidth: alignOpt === 'justify' ? width : undefined,
          });

          if (ts.underline) {
            const lineW = Math.min(width, pdf.getTextWidth(line));
            const ulX =
              alignOpt === 'center'
                ? textX - lineW / 2
                : alignOpt === 'right'
                ? textX - lineW
                : textX;
            pdf.setDrawColor(r, g, b);
            pdf.setLineWidth(0.2);
            pdf.line(ulX, baselineY + 0.6, ulX + lineW, baselineY + 0.6);
          }
        }
        y += lineHeightMm;
      }
    }

    return y;
  };

  // ─── Vector Table Renderer with Merged Cells, Auto Row Height & Header Repeat ───
  const renderTableBlock = (
    table: TableBlock,
    containerX: number,
    containerW: number,
    startY: number,
    allowPageBreak = true
  ): number => {
    const ts = table.tableStyle;
    const tableW = (containerW * (ts.widthPercent || 100)) / 100;
    const tableX =
      ts.alignment === 'center'
        ? containerX + (containerW - tableW) / 2
        : ts.alignment === 'right'
        ? containerX + (containerW - tableW)
        : containerX;

    const colWidthsMm = table.columnWidths.map((pct) => (tableW * pct) / 100);
    const padMm = Math.max(1.2, (ts.cellPadding || 6) * PX_TO_MM);
    const borderW = Math.max(0.15, (ts.borderWidth || 1) * PX_TO_MM);
    const [br, bg, bb] = hexToRgb(ts.borderColor, [203, 213, 225]);
    const fontName = mapFontFamily(theme.fontFamily);

    // Precompute minimum height of each row based on non-rowSpanned cells first
    const numRows = table.rows.length;
    const rowHeights: number[] = table.rows.map((row) => {
      let maxH = row.height ? row.height * PX_TO_MM : 6.2;
      row.cells.forEach((cell, cIdx) => {
        if (cell.mergedInto) return;
        const spanCols = Math.max(1, cell.colSpan || 1);
        const spanW = colWidthsMm
          .slice(cIdx, cIdx + spanCols)
          .reduce((a, b) => a + b, 0);
        const innerW = Math.max(6, spanW - padMm * 2);
        const fSize = cell.style.fontSize || ts.fontSize || 9.5;
        const isBold =
          cell.style.bold !== undefined ? cell.style.bold : Boolean(row.isHeader && ts.headerBold);

        pdf.setFont(fontName, resolveFontStyle(isBold, cell.style.italic));
        pdf.setFontSize(fSize);
        const lines = (cell.content || '').split('\n').flatMap((p) =>
          p.length === 0 ? [''] : (pdf.splitTextToSize(p, innerW) as string[])
        );
        const lineH = fSize * PT_TO_MM * 1.35;
        const neededH = Math.max(1, lines.length) * lineH + padMm * 2;
        if ((cell.rowSpan || 1) === 1 && neededH > maxH) {
          maxH = neededH;
        }
      });
      return maxH;
    });

    // Ensure multi-row spanned cells also fit vertically
    table.rows.forEach((row, rIdx) => {
      row.cells.forEach((cell, cIdx) => {
        if (cell.mergedInto || (cell.rowSpan || 1) <= 1) return;
        const spanCols = Math.max(1, cell.colSpan || 1);
        const spanW = colWidthsMm
          .slice(cIdx, cIdx + spanCols)
          .reduce((a, b) => a + b, 0);
        const innerW = Math.max(6, spanW - padMm * 2);
        const fSize = cell.style.fontSize || ts.fontSize || 9.5;
        const isBold =
          cell.style.bold !== undefined ? cell.style.bold : Boolean(row.isHeader && ts.headerBold);

        pdf.setFont(fontName, resolveFontStyle(isBold, cell.style.italic));
        pdf.setFontSize(fSize);
        const lines = (cell.content || '').split('\n').flatMap((p) =>
          p.length === 0 ? [''] : (pdf.splitTextToSize(p, innerW) as string[])
        );
        const neededH = Math.max(1, lines.length) * (fSize * PT_TO_MM * 1.35) + padMm * 2;
        const endR = Math.min(numRows - 1, rIdx + cell.rowSpan - 1);
        let currentSpanH = 0;
        for (let rr = rIdx; rr <= endR; rr++) currentSpanH += rowHeights[rr];
        if (neededH > currentSpanH) {
          rowHeights[endR] += neededH - currentSpanH;
        }
      });
    });

    const drawSingleRow = (row: TableRow, rIdx: number, rowY: number) => {
      const isHeader = Boolean(row.isHeader);
      let cursorX = tableX;

      row.cells.forEach((cell, cIdx) => {
        const colW = colWidthsMm[cIdx] || 20;
        if (cell.mergedInto) {
          cursorX += colW;
          return;
        }

        const spanCols = Math.max(1, cell.colSpan || 1);
        const spanRows = Math.max(1, cell.rowSpan || 1);
        const cellW = colWidthsMm
          .slice(cIdx, cIdx + spanCols)
          .reduce((a, b) => a + b, 0);
        let cellH = 0;
        for (let rr = rIdx; rr < Math.min(numRows, rIdx + spanRows); rr++) {
          cellH += rowHeights[rr];
        }

        // Cell background fill
        const cellBg =
          cell.style.backgroundColor ||
          (isHeader
            ? ts.headerBgColor
            : ts.stripedRows && rIdx % 2 === 1
            ? ts.stripeColor
            : '');

        if (cellBg && cellBg !== 'transparent') {
          const [fr, fg, fb] = hexToRgb(cellBg, [241, 245, 249]);
          pdf.setFillColor(fr, fg, fb);
          pdf.rect(cursorX, rowY, cellW, cellH, 'F');
        }

        // Cell border
        if (ts.borderEnabled) {
          pdf.setDrawColor(br, bg, bb);
          pdf.setLineWidth(borderW);
          pdf.rect(cursorX, rowY, cellW, cellH, 'S');
        }

        // Cell text
        const textVal = cell.content || '';
        if (textVal.length > 0) {
          const fSize = cell.style.fontSize || ts.fontSize || 9.5;
          const isBold =
            cell.style.bold !== undefined
              ? cell.style.bold
              : Boolean(isHeader && ts.headerBold);
          const textColorHex =
            cell.style.color || (isHeader ? ts.headerTextColor : ts.textColor || theme.bodyColor);
          const [tr, tg, tb] = hexToRgb(textColorHex, [17, 24, 39]);

          pdf.setFont(fontName, resolveFontStyle(isBold, cell.style.italic));
          pdf.setFontSize(fSize);
          pdf.setTextColor(tr, tg, tb);

          const innerW = Math.max(6, cellW - padMm * 2);
          const lines = textVal.split('\n').flatMap((p) =>
            p.length === 0 ? [''] : (pdf.splitTextToSize(p, innerW) as string[])
          );
          const lineH = fSize * PT_TO_MM * 1.35;
          const textBlockH = lines.length * lineH;

          const vAlign = cell.style.verticalAlign || 'middle';
          let textStartY = rowY + padMm;
          if (vAlign === 'middle') {
            textStartY = rowY + Math.max(padMm, (cellH - textBlockH) / 2);
          } else if (vAlign === 'bottom') {
            textStartY = rowY + Math.max(padMm, cellH - padMm - textBlockH);
          }

          const hAlign = cell.style.textAlign || 'left';
          lines.forEach((line, lIdx) => {
            const baselineY = textStartY + lIdx * lineH + fSize * PT_TO_MM * 0.82;
            const tx =
              hAlign === 'center'
                ? cursorX + cellW / 2
                : hAlign === 'right'
                ? cursorX + cellW - padMm
                : cursorX + padMm;
            pdf.text(line, tx, baselineY, { align: hAlign });

            if (cell.style.underline && line.length > 0) {
              const lw = Math.min(innerW, pdf.getTextWidth(line));
              const ux =
                hAlign === 'center'
                  ? tx - lw / 2
                  : hAlign === 'right'
                  ? tx - lw
                  : tx;
              pdf.setDrawColor(tr, tg, tb);
              pdf.setLineWidth(0.18);
              pdf.line(ux, baselineY + 0.5, ux + lw, baselineY + 0.5);
            }
          });
        }

        cursorX += colW;
      });
    };

    let y = startY;
    const headerRow = table.rows[0]?.isHeader ? table.rows[0] : null;

    for (let rIdx = 0; rIdx < numRows; rIdx++) {
      const row = table.rows[rIdx];
      // Calculate max span height starting at this row so merged vertical groups stay intact
      let groupSpan = 1;
      row.cells.forEach((c) => {
        if (!c.mergedInto && c.rowSpan > groupSpan) {
          groupSpan = c.rowSpan;
        }
      });
      let neededH = 0;
      for (let rr = rIdx; rr < Math.min(numRows, rIdx + groupSpan); rr++) {
        neededH += rowHeights[rr];
      }

      if (allowPageBreak && y + neededH > maxY && y > marginTop + 2) {
        y = addNewPdfPage();
        if (ts.repeatHeaderOnPageBreak && headerRow && rIdx > 0) {
          drawSingleRow(headerRow, 0, y);
          y += rowHeights[0];
        }
      }

      drawSingleRow(row, rIdx, y);
      y += rowHeights[rIdx];
    }

    return y;
  };

  // ─── Recursive Block Renderer ───
  const renderBlock = (
    block: DesignerBlock,
    containerX: number,
    containerW: number,
    startY: number,
    allowPageBreak = true
  ): number => {
    if (block.hidden) return startY;

    const box = block.box || {};
    const mTop = (box.marginTop ?? 0) * PX_TO_MM;
    const mBot = (box.marginBottom ?? 0) * PX_TO_MM;
    const padT = (box.paddingTop ?? 0) * PX_TO_MM;
    const padR = (box.paddingRight ?? 0) * PX_TO_MM;
    const padB = (box.paddingBottom ?? 0) * PX_TO_MM;
    const padL = (box.paddingLeft ?? 0) * PX_TO_MM;

    const blockW = (containerW * (box.widthPercent ?? 100)) / 100;
    const blockX =
      box.blockAlign === 'center'
        ? containerX + (containerW - blockW) / 2
        : box.blockAlign === 'right'
        ? containerX + (containerW - blockW)
        : containerX;

    let y = startY + mTop;
    const innerX = blockX + padL;
    const innerW = Math.max(12, blockW - padL - padR);
    const boxStartY = y;
    y += padT;

    switch (block.type) {
      case 'page-break': {
        if (allowPageBreak) {
          return addNewPdfPage();
        }
        return startY;
      }

      case 'spacer': {
        return y + block.heightPx * PX_TO_MM + padB + mBot;
      }

      case 'divider': {
        const divW = (innerW * (block.widthPercent || 100)) / 100;
        const divX = innerX + (innerW - divW) / 2;
        if (allowPageBreak && y + 3 > maxY) {
          y = addNewPdfPage();
        }
        const [r, g, b] = hexToRgb(block.color, [17, 24, 39]);
        pdf.setDrawColor(r, g, b);
        pdf.setLineWidth(Math.max(0.2, block.thickness * PX_TO_MM));
        if (block.lineStyle === 'dashed') {
          pdf.setLineDashPattern([2.5, 1.5], 0);
        } else if (block.lineStyle === 'dotted') {
          pdf.setLineDashPattern([0.8, 1.2], 0);
        }
        pdf.line(divX, y + 1.2, divX + divW, y + 1.2);
        pdf.setLineDashPattern([], 0);
        y += 2.6;
        break;
      }

      case 'heading':
      case 'paragraph':
      case 'text': {
        y = renderTextLines(block.text, block.textStyle, innerX, innerW, y, allowPageBreak);
        break;
      }

      case 'bullet-list': {
        const bullet = block.bulletChar || '•';
        const indentMm = 4.2;
        for (const item of block.items) {
          const itemStartY = y;
          const fontSize = block.textStyle.fontSize || theme.baseFontSize;
          const [r, g, b] = hexToRgb(block.textStyle.color || theme.bodyColor);
          const lineHeightMm = fontSize * PT_TO_MM * (block.textStyle.lineHeight || 1.4);
          if (allowPageBreak && itemStartY + lineHeightMm > maxY) {
            y = addNewPdfPage();
          }
          pdf.setFont(mapFontFamily(block.textStyle.fontFamily || theme.fontFamily), 'normal');
          pdf.setFontSize(fontSize);
          pdf.setTextColor(r, g, b);
          pdf.text(bullet, innerX + 1.2, y + fontSize * PT_TO_MM * 0.85);
          y = renderTextLines(
            item,
            block.textStyle,
            innerX + indentMm,
            innerW - indentMm,
            y,
            allowPageBreak
          );
          y += 0.6;
        }
        break;
      }

      case 'numbered-list': {
        const indentMm = 5.5;
        block.items.forEach((item, idx) => {
          const fontSize = block.textStyle.fontSize || theme.baseFontSize;
          const [r, g, b] = hexToRgb(block.textStyle.color || theme.bodyColor);
          const lineHeightMm = fontSize * PT_TO_MM * (block.textStyle.lineHeight || 1.4);
          if (allowPageBreak && y + lineHeightMm > maxY) {
            y = addNewPdfPage();
          }
          pdf.setFont(mapFontFamily(block.textStyle.fontFamily || theme.fontFamily), 'normal');
          pdf.setFontSize(fontSize);
          pdf.setTextColor(r, g, b);
          pdf.text(`${idx + 1}.`, innerX + 0.5, y + fontSize * PT_TO_MM * 0.85);
          y = renderTextLines(
            item,
            block.textStyle,
            innerX + indentMm,
            innerW - indentMm,
            y,
            allowPageBreak
          );
          y += 0.6;
        });
        break;
      }

      case 'image': {
        if (block.src && block.src.startsWith('data:image/')) {
          const imgW = Math.min(innerW, block.widthPx * PX_TO_MM);
          const imgH = (block.heightPx || block.widthPx) * PX_TO_MM;
          if (allowPageBreak && y + imgH > maxY) {
            y = addNewPdfPage();
          }
          const imgX =
            block.align === 'center'
              ? innerX + (innerW - imgW) / 2
              : block.align === 'right'
              ? innerX + (innerW - imgW)
              : innerX;
          const format = block.src.includes('image/png') ? 'PNG' : 'JPEG';
          try {
            pdf.addImage(block.src, format, imgX, y, imgW, imgH);
            y += imgH + 1.5;
          } catch {
            // Skip malformed image silently
          }
        }
        break;
      }

      case 'table': {
        y = renderTableBlock(block, innerX, innerW, y, allowPageBreak);
        break;
      }

      case 'section': {
        // Keep section heading attached to at least ~14mm of content below it
        if (allowPageBreak && y + 14 > maxY) {
          y = addNewPdfPage();
        }
        const titleText = (block.title || '').toUpperCase();
        if (block.headingStyle === 'filled') {
          const barH = (block.titleStyle.fontSize || 11.5) * PT_TO_MM * 1.45 + 2.2;
          const [pr, pg, pb] = hexToRgb(theme.primaryColor, [17, 24, 39]);
          pdf.setFillColor(pr, pg, pb);
          pdf.rect(innerX, y, innerW, barH, 'F');
          renderTextLines(
            titleText,
            block.titleStyle,
            innerX + 2.5,
            innerW - 5,
            y + 1.1,
            false,
            '#ffffff'
          );
          y += barH + 1.8;
        } else {
          y = renderTextLines(titleText, block.titleStyle, innerX, innerW, y, allowPageBreak);
          if (block.headingStyle === 'underline' || block.headingStyle === 'accent-bar') {
            const [lr, lg, lb] = hexToRgb(
              block.headingStyle === 'accent-bar' ? theme.accentColor : theme.primaryColor,
              [17, 24, 39]
            );
            pdf.setDrawColor(lr, lg, lb);
            pdf.setLineWidth(block.headingStyle === 'accent-bar' ? 0.6 : 0.3);
            pdf.line(innerX, y + 0.5, innerX + innerW, y + 0.5);
            y += 2.2;
          } else {
            y += 1.0;
          }
        }

        const childGap = (block.sectionSpacing ?? 6) * PX_TO_MM;
        block.children.forEach((child, idx) => {
          y = renderBlock(child, innerX, innerW, y, allowPageBreak);
          if (idx < block.children.length - 1) {
            y += childGap;
          }
        });
        break;
      }

      case 'columns': {
        const gapMm = (block.gapPx ?? 14) * PX_TO_MM;
        const totalGap = gapMm * (block.columns.length - 1);
        const usableW = Math.max(20, innerW - totalGap);
        const colStartY = y;

        let colCursorX = innerX;
        let maxColEndY = colStartY;

        // If columns start very close to page bottom, push the whole column block cleanly
        if (allowPageBreak && colStartY + 22 > maxY) {
          y = addNewPdfPage();
        }
        const effectiveStartY = y;

        block.columns.forEach((col, cIdx) => {
          const pct = block.columnWidths[cIdx] || 100 / block.columns.length;
          const colW = (usableW * pct) / 100;
          const colPad = (col.padding ?? 4) * PX_TO_MM;
          let colY = effectiveStartY + colPad;

          const renderedStartY = effectiveStartY;
          col.blocks.forEach((child) => {
            // Render column children within the column's vertical flow
            colY = renderBlock(
              child,
              colCursorX + colPad,
              Math.max(10, colW - colPad * 2),
              colY,
              false
            );
          });
          colY += colPad;

          // Draw subtle column background/border behind if styled (or outline)
          if (col.borderWidth && col.borderWidth > 0) {
            const [cr, cg, cb] = hexToRgb(col.borderColor, [203, 213, 225]);
            pdf.setDrawColor(cr, cg, cb);
            pdf.setLineWidth(Math.max(0.2, col.borderWidth * PX_TO_MM));
            pdf.rect(colCursorX, renderedStartY, colW, colY - renderedStartY, 'S');
          }

          if (colY > maxColEndY) {
            maxColEndY = colY;
          }
          colCursorX += colW + gapMm;
        });

        y = maxColEndY;
        break;
      }
    }

    // Draw box border if enabled (on single-page blocks)
    const boxEndY = y + padB;
    if (box.borderWidth && box.borderWidth > 0 && box.borderStyle !== 'none' && boxEndY > boxStartY) {
      const [br, bg, bb] = hexToRgb(box.borderColor, [203, 213, 225]);
      pdf.setDrawColor(br, bg, bb);
      pdf.setLineWidth(Math.max(0.2, box.borderWidth * PX_TO_MM));
      pdf.rect(blockX, boxStartY, blockW, boxEndY - boxStartY, 'S');
    }

    return boxEndY + mBot;
  };

  // Render every document page cleanly (ignoring empty trailing pages to prevent blank PDF pages)
  const nonEmptyPages = doc.pages.filter(
    (p, idx) => idx === 0 || p.blocks.some((b) => !b.hidden)
  );

  nonEmptyPages.forEach((page, pageIdx) => {
    let y = pageIdx === 0 ? marginTop : addNewPdfPage();
    const gapMm = (ps.sectionSpacing ?? 12) * PX_TO_MM;

    page.blocks.forEach((block, bIdx) => {
      y = renderBlock(block, marginLeft, contentWidth, y, true);
      if (bIdx < page.blocks.length - 1 && !block.hidden) {
        y += gapMm * 0.45;
      }
    });
  });

  return pdf;
}

export async function exportCustomDocumentToPDF(
  doc: CustomDocument,
  fileName?: string
): Promise<void> {
  const pdf = await buildCustomDocumentPDF(doc);
  const safeName = (fileName || doc.title || 'custom_resume')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_');
  pdf.save(`${safeName}.pdf`);
}
