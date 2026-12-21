export type DesignerFontFamily =
  | 'Times New Roman'
  | 'Georgia'
  | 'Arial'
  | 'Helvetica'
  | 'Courier New';

export type HorizontalAlign = 'left' | 'center' | 'right' | 'justify';
export type SimpleAlign = 'left' | 'center' | 'right';
export type VerticalAlign = 'top' | 'middle' | 'bottom';

export interface TextStyle {
  fontFamily?: DesignerFontFamily;
  fontSize: number; // pt
  fontWeight?: 'normal' | 'semibold' | 'bold';
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color: string;
  align: HorizontalAlign;
  lineHeight: number;
  letterSpacing: number; // px
}

export interface BlockBoxStyle {
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number; // px
  borderStyle?: 'solid' | 'dashed' | 'dotted' | 'none';
  borderRadius?: number; // px
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginBottom?: number;
  widthPercent?: number; // 20 - 100
  minHeightPx?: number;
  blockAlign?: SimpleAlign;
}

export interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSize?: number; // pt
  color?: string;
  backgroundColor?: string;
  textAlign?: SimpleAlign;
  verticalAlign?: VerticalAlign;
}

export interface TableCell {
  id: string;
  content: string;
  rowSpan: number;
  colSpan: number;
  /** If this cell is covered by another merged cell, points to the master cell id */
  mergedInto?: string;
  style: CellStyle;
}

export interface TableRow {
  id: string;
  height?: number; // px min height
  isHeader?: boolean;
  cells: TableCell[];
}

export interface TableStyle {
  widthPercent: number; // 40 - 100
  alignment: SimpleAlign;
  borderEnabled: boolean;
  borderColor: string;
  borderWidth: number; // px (0.5 - 3)
  cellPadding: number; // px (3 - 18)
  headerBgColor: string;
  headerTextColor: string;
  headerBold: boolean;
  repeatHeaderOnPageBreak: boolean;
  stripedRows: boolean;
  stripeColor: string;
  fontSize: number; // default pt
  textColor: string;
}

export type BlockType =
  | 'heading'
  | 'paragraph'
  | 'text'
  | 'section'
  | 'table'
  | 'image'
  | 'divider'
  | 'bullet-list'
  | 'numbered-list'
  | 'columns'
  | 'spacer'
  | 'page-break';

export interface BaseBlock {
  id: string;
  type: BlockType;
  hidden?: boolean;
  box: BlockBoxStyle;
}

export interface HeadingBlock extends BaseBlock {
  type: 'heading';
  text: string;
  level: 1 | 2 | 3;
  textStyle: TextStyle;
}

export interface ParagraphBlock extends BaseBlock {
  type: 'paragraph';
  text: string;
  textStyle: TextStyle;
}

export interface TextBlock extends BaseBlock {
  type: 'text';
  text: string;
  textStyle: TextStyle;
}

export interface BulletListBlock extends BaseBlock {
  type: 'bullet-list';
  items: string[];
  bulletChar: '•' | '▪' | '–';
  textStyle: TextStyle;
}

export interface NumberedListBlock extends BaseBlock {
  type: 'numbered-list';
  items: string[];
  textStyle: TextStyle;
}

export interface DividerBlock extends BaseBlock {
  type: 'divider';
  color: string;
  thickness: number; // px
  lineStyle: 'solid' | 'dashed' | 'dotted';
  widthPercent: number;
}

export interface SpacerBlock extends BaseBlock {
  type: 'spacer';
  heightPx: number;
}

export interface PageBreakBlock extends BaseBlock {
  type: 'page-break';
  label?: string;
}

export interface ImageBlock extends BaseBlock {
  type: 'image';
  src: string;
  alt: string;
  widthPx: number;
  heightPx?: number;
  align: SimpleAlign;
  borderRadius: number;
}

export interface TableBlock extends BaseBlock {
  type: 'table';
  caption?: string;
  rows: TableRow[];
  columnWidths: number[]; // percentages summing to ~100
  tableStyle: TableStyle;
}

export interface DesignerColumn {
  id: string;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  padding?: number;
  blocks: DesignerBlock[];
}

export interface ColumnsBlock extends BaseBlock {
  type: 'columns';
  columnCount: 2 | 3;
  columnWidths: number[]; // percentages summing to 100
  gapPx: number;
  columns: DesignerColumn[];
}

export type SectionHeadingStyle = 'underline' | 'accent-bar' | 'filled' | 'plain';

export interface SectionBlock extends BaseBlock {
  type: 'section';
  title: string;
  headingStyle: SectionHeadingStyle;
  sectionSpacing: number; // px gap between child blocks
  titleStyle: TextStyle;
  children: DesignerBlock[];
}

export type DesignerBlock =
  | HeadingBlock
  | ParagraphBlock
  | TextBlock
  | SectionBlock
  | TableBlock
  | ImageBlock
  | DividerBlock
  | BulletListBlock
  | NumberedListBlock
  | ColumnsBlock
  | SpacerBlock
  | PageBreakBlock;

export interface CustomPage {
  id: string;
  blocks: DesignerBlock[];
}

export interface PageSettings {
  size: 'a4';
  orientation: 'portrait' | 'landscape';
  marginTop: number; // mm
  marginRight: number; // mm
  marginBottom: number; // mm
  marginLeft: number; // mm
  backgroundColor: string;
  borderEnabled: boolean;
  borderColor: string;
  borderWidth: number; // px
  sectionSpacing: number; // px
}

export interface DocumentTheme {
  fontFamily: DesignerFontFamily;
  baseFontSize: number; // pt
  lineHeight: number;
  primaryColor: string;
  accentColor: string;
  headingColor: string;
  bodyColor: string;
  backgroundColor: string;
}

export interface CustomDocument {
  id: string;
  title: string;
  version: number;
  pages: CustomPage[];
  pageSettings: PageSettings;
  theme: DocumentTheme;
  createdAt: string;
  updatedAt: string;
}

export interface SavedCustomTemplate {
  id: string;
  userId: string;
  name: string;
  description?: string;
  document: CustomDocument;
  createdAt: string;
  updatedAt: string;
}

export interface CellRange {
  tableId: string;
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export interface ColorPreset {
  id: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  headingColor: string;
  bodyColor: string;
  backgroundColor: string;
}

export const DESIGNER_COLOR_PRESETS: ColorPreset[] = [
  {
    id: 'classic-noir',
    name: 'Classic Editorial',
    primaryColor: '#111827',
    accentColor: '#374151',
    headingColor: '#111827',
    bodyColor: '#1f2937',
    backgroundColor: '#ffffff',
  },
  {
    id: 'slate-navy',
    name: 'Executive Navy',
    primaryColor: '#1e3a5f',
    accentColor: '#2563eb',
    headingColor: '#1e3a5f',
    bodyColor: '#1e293b',
    backgroundColor: '#ffffff',
  },
  {
    id: 'forest-academic',
    name: 'Forest Academic',
    primaryColor: '#14532d',
    accentColor: '#15803d',
    headingColor: '#14532d',
    bodyColor: '#1f2937',
    backgroundColor: '#ffffff',
  },
  {
    id: 'burgundy-scholar',
    name: 'Burgundy Scholar',
    primaryColor: '#7f1d1d',
    accentColor: '#991b1b',
    headingColor: '#7f1d1d',
    bodyColor: '#1f2937',
    backgroundColor: '#ffffff',
  },
  {
    id: 'charcoal-indigo',
    name: 'Modern Indigo',
    primaryColor: '#312e81',
    accentColor: '#4f46e5',
    headingColor: '#1e1b4b',
    bodyColor: '#1f2937',
    backgroundColor: '#ffffff',
  },
  {
    id: 'warm-espresso',
    name: 'Warm Espresso',
    primaryColor: '#451a03',
    accentColor: '#92400e',
    headingColor: '#451a03',
    bodyColor: '#292524',
    backgroundColor: '#fffdf9',
  },
];

export const DESIGNER_FONT_FAMILIES: { value: DesignerFontFamily; label: string; css: string }[] = [
  { value: 'Times New Roman', label: 'Times New Roman', css: '"Times New Roman", Times, serif' },
  { value: 'Georgia', label: 'Georgia Serif', css: 'Georgia, "Times New Roman", serif' },
  { value: 'Arial', label: 'Arial Sans', css: 'Arial, Helvetica, sans-serif' },
  { value: 'Helvetica', label: 'Helvetica Neue', css: 'Helvetica, Arial, sans-serif' },
  { value: 'Courier New', label: 'Courier Monospace', css: '"Courier New", Courier, monospace' },
];

export function getFontCss(font?: DesignerFontFamily): string {
  const found = DESIGNER_FONT_FAMILIES.find((f) => f.value === font);
  return found ? found.css : '"Times New Roman", Times, serif';
}

export const CUSTOM_SECTION_PRESETS = [
  'Personal Information',
  'Career Objective',
  'Professional Summary',
  'Education',
  'Technical Skills',
  'Work Experience',
  'Projects',
  'Internships',
  'Certifications',
  'Achievements',
  'Publications',
  'Research',
  'Extracurricular Activities',
  'References',
  'Additional Information',
];
