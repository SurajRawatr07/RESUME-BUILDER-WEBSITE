import {
  CustomDocument,
  DesignerBlock,
  DocumentTheme,
  PageSettings,
  TableBlock,
  TableCell,
  TableRow,
  SectionBlock,
  ColumnsBlock,
  HeadingBlock,
  ParagraphBlock,
  TextBlock,
  BulletListBlock,
  NumberedListBlock,
  DividerBlock,
  SpacerBlock,
  PageBreakBlock,
  ImageBlock,
} from '@/types/customDesigner';
import { TemplateType } from '@/types/resume';
import { getDemoDataForTemplate } from '@/data/demoResumeData';
import { UserProfile } from '@/lib/api';

let idCounter = 1;
export function createDesignerId(prefix = 'blk'): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export const DEFAULT_THEME: DocumentTheme = {
  fontFamily: 'Times New Roman',
  baseFontSize: 10.5,
  lineHeight: 1.45,
  primaryColor: '#111827',
  accentColor: '#374151',
  headingColor: '#111827',
  bodyColor: '#1f2937',
  backgroundColor: '#ffffff',
};

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  size: 'a4',
  orientation: 'portrait',
  marginTop: 14,
  marginRight: 14,
  marginBottom: 14,
  marginLeft: 14,
  backgroundColor: '#ffffff',
  borderEnabled: false,
  borderColor: '#cbd5e1',
  borderWidth: 1,
  sectionSpacing: 12,
};

export function createTableCell(content = '', isHeader = false): TableCell {
  return {
    id: createDesignerId('cell'),
    content,
    rowSpan: 1,
    colSpan: 1,
    style: {
      bold: isHeader,
      italic: false,
      underline: false,
      textAlign: 'left',
      verticalAlign: 'middle',
    },
  };
}

export function createTableBlock(
  rowsCount = 3,
  colsCount = 3,
  options?: {
    headers?: string[];
    bodyRows?: string[][];
    theme?: DocumentTheme;
    caption?: string;
  }
): TableBlock {
  const theme = options?.theme || DEFAULT_THEME;
  const safeRows = Math.max(1, Math.min(25, rowsCount));
  const safeCols = Math.max(1, Math.min(10, colsCount));

  const baseWidth = Number((100 / safeCols).toFixed(2));
  const columnWidths = Array.from({ length: safeCols }, (_, idx) =>
    idx === safeCols - 1
      ? Number((100 - baseWidth * (safeCols - 1)).toFixed(2))
      : baseWidth
  );

  const rows: TableRow[] = [];

  for (let r = 0; r < safeRows; r++) {
    const isHeader = r === 0;
    const cells: TableCell[] = [];
    for (let c = 0; c < safeCols; c++) {
      let text = '';
      if (isHeader && options?.headers && options.headers[c] !== undefined) {
        text = options.headers[c];
      } else if (!isHeader && options?.bodyRows && options.bodyRows[r - 1]?.[c] !== undefined) {
        text = options.bodyRows[r - 1][c];
      } else if (isHeader && !options?.headers) {
        text = `Column ${c + 1}`;
      }
      cells.push(createTableCell(text, isHeader));
    }
    rows.push({
      id: createDesignerId('row'),
      isHeader,
      cells,
    });
  }

  return {
    id: createDesignerId('tbl'),
    type: 'table',
    caption: options?.caption || '',
    box: {
      marginTop: 4,
      marginBottom: 8,
      widthPercent: 100,
      blockAlign: 'left',
    },
    rows,
    columnWidths,
    tableStyle: {
      widthPercent: 100,
      alignment: 'left',
      borderEnabled: true,
      borderColor: '#cbd5e1',
      borderWidth: 1,
      cellPadding: 7,
      headerBgColor: '#f1f5f9',
      headerTextColor: theme.headingColor,
      headerBold: true,
      repeatHeaderOnPageBreak: true,
      stripedRows: false,
      stripeColor: '#f8fafc',
      fontSize: 9.5,
      textColor: theme.bodyColor,
    },
  };
}

export interface TableTemplatePreset {
  id: string;
  name: string;
  description: string;
  headers: string[];
  rows: string[][];
}

export const TABLE_TEMPLATE_PRESETS: TableTemplatePreset[] = [
  {
    id: 'education',
    name: 'Education Table',
    description: 'Qualifications, institution, graduation year, and academic score.',
    headers: ['Qualification', 'Institution', 'Year', 'Result'],
    rows: [
      ['BCA', 'University Name', '2027', 'CGPA 8.9'],
      ['Higher Secondary (XII)', 'School Name', '2024', '92%'],
    ],
  },
  {
    id: 'academic-performance',
    name: 'Academic Performance Table',
    description: 'Semester-wise subjects, marks, and grades.',
    headers: ['Semester', 'Subject', 'Marks', 'Grade'],
    rows: [
      ['Semester 1', 'Data Structures & Algorithms', '94 / 100', 'A+'],
      ['Semester 2', 'Database Management Systems', '91 / 100', 'A+'],
    ],
  },
  {
    id: 'work-experience',
    name: 'Work Experience Table',
    description: 'Structured career history across organizations and roles.',
    headers: ['Company', 'Position', 'Duration', 'Responsibilities'],
    rows: [
      ['Organization Name', 'Software Engineer', '2024 – Present', 'Designed scalable APIs and responsive web interfaces.'],
    ],
  },
  {
    id: 'project-details',
    name: 'Project Details Table',
    description: 'Project title, stack, and key engineering outcomes.',
    headers: ['Project', 'Technologies', 'Description'],
    rows: [
      ['Resume Craft Studio', 'React, TypeScript, Tailwind CSS', 'Built a modular resume builder with live preview and vector PDF export.'],
    ],
  },
];

export function createTableFromPreset(presetId: string, theme: DocumentTheme = DEFAULT_THEME): TableBlock {
  const preset = TABLE_TEMPLATE_PRESETS.find((p) => p.id === presetId) || TABLE_TEMPLATE_PRESETS[0];
  return createTableBlock(preset.rows.length + 1, preset.headers.length, {
    headers: preset.headers,
    bodyRows: preset.rows,
    theme,
    caption: '',
  });
}

export function createHeadingBlock(
  text = 'Full Name / Section Heading',
  level: 1 | 2 | 3 = 1,
  theme: DocumentTheme = DEFAULT_THEME
): HeadingBlock {
  const sizeMap = { 1: 20, 2: 14, 3: 11.5 };
  return {
    id: createDesignerId('hdg'),
    type: 'heading',
    text,
    level,
    box: { marginTop: 2, marginBottom: 6, widthPercent: 100, blockAlign: 'left' },
    textStyle: {
      fontFamily: theme.fontFamily,
      fontSize: sizeMap[level],
      bold: true,
      italic: false,
      underline: false,
      color: theme.headingColor,
      align: 'left',
      lineHeight: 1.25,
      letterSpacing: 0,
    },
  };
}

export function createParagraphBlock(
  text = 'Write a concise summary of your experience, achievements, or role impact here.',
  theme: DocumentTheme = DEFAULT_THEME
): ParagraphBlock {
  return {
    id: createDesignerId('para'),
    type: 'paragraph',
    text,
    box: { marginTop: 2, marginBottom: 6, widthPercent: 100, blockAlign: 'left' },
    textStyle: {
      fontFamily: theme.fontFamily,
      fontSize: theme.baseFontSize,
      bold: false,
      italic: false,
      underline: false,
      color: theme.bodyColor,
      align: 'left',
      lineHeight: theme.lineHeight,
      letterSpacing: 0,
    },
  };
}

export function createTextBlock(
  text = 'email@example.com | +1 (555) 123-4567 | City, Country',
  theme: DocumentTheme = DEFAULT_THEME
): TextBlock {
  return {
    id: createDesignerId('txt'),
    type: 'text',
    text,
    box: { marginTop: 1, marginBottom: 4, widthPercent: 100, blockAlign: 'left' },
    textStyle: {
      fontFamily: theme.fontFamily,
      fontSize: 9.5,
      bold: false,
      italic: false,
      underline: false,
      color: theme.bodyColor,
      align: 'left',
      lineHeight: 1.35,
      letterSpacing: 0,
    },
  };
}

export function createBulletListBlock(
  items = [
    'Delivered measurable performance improvements across core user workflows.',
    'Collaborated cross-functionally to ship production-ready features on schedule.',
  ],
  theme: DocumentTheme = DEFAULT_THEME
): BulletListBlock {
  return {
    id: createDesignerId('blist'),
    type: 'bullet-list',
    items,
    bulletChar: '•',
    box: { marginTop: 2, marginBottom: 6, widthPercent: 100, blockAlign: 'left' },
    textStyle: {
      fontFamily: theme.fontFamily,
      fontSize: theme.baseFontSize,
      bold: false,
      italic: false,
      underline: false,
      color: theme.bodyColor,
      align: 'left',
      lineHeight: theme.lineHeight,
      letterSpacing: 0,
    },
  };
}

export function createNumberedListBlock(
  items = [
    'First milestone or key responsibility.',
    'Second measurable outcome or recognition.',
  ],
  theme: DocumentTheme = DEFAULT_THEME
): NumberedListBlock {
  return {
    id: createDesignerId('nlist'),
    type: 'numbered-list',
    items,
    box: { marginTop: 2, marginBottom: 6, widthPercent: 100, blockAlign: 'left' },
    textStyle: {
      fontFamily: theme.fontFamily,
      fontSize: theme.baseFontSize,
      bold: false,
      italic: false,
      underline: false,
      color: theme.bodyColor,
      align: 'left',
      lineHeight: theme.lineHeight,
      letterSpacing: 0,
    },
  };
}

export function createDividerBlock(theme: DocumentTheme = DEFAULT_THEME): DividerBlock {
  return {
    id: createDesignerId('div'),
    type: 'divider',
    color: theme.primaryColor,
    thickness: 1,
    lineStyle: 'solid',
    widthPercent: 100,
    box: { marginTop: 6, marginBottom: 6, widthPercent: 100, blockAlign: 'center' },
  };
}

export function createSpacerBlock(heightPx = 16): SpacerBlock {
  return {
    id: createDesignerId('spc'),
    type: 'spacer',
    heightPx,
    box: { marginTop: 0, marginBottom: 0, widthPercent: 100 },
  };
}

export function createPageBreakBlock(): PageBreakBlock {
  return {
    id: createDesignerId('pbrk'),
    type: 'page-break',
    label: 'Page Break',
    box: { marginTop: 4, marginBottom: 4, widthPercent: 100 },
  };
}

export function createImageBlock(src = '', alt = 'Resume photo'): ImageBlock {
  return {
    id: createDesignerId('img'),
    type: 'image',
    src,
    alt,
    widthPx: 96,
    heightPx: 96,
    align: 'left',
    borderRadius: 6,
    box: { marginTop: 4, marginBottom: 8, widthPercent: 100, blockAlign: 'left' },
  };
}

export function createSectionBlock(
  title = 'Custom Section',
  theme: DocumentTheme = DEFAULT_THEME,
  children?: DesignerBlock[]
): SectionBlock {
  const defaultChildren: DesignerBlock[] =
    children ||
    (title === 'Education'
      ? [createTableFromPreset('education', theme)]
      : title === 'Projects'
      ? [createTableFromPreset('project-details', theme)]
      : title === 'Technical Skills'
      ? [
          createParagraphBlock(
            'Languages: TypeScript, JavaScript, Python, SQL · Frameworks: React, Node.js · Tools: Git, Docker, AWS',
            theme
          ),
        ]
      : title === 'Work Experience' || title === 'Internships'
      ? [
          createTextBlock('Software Engineer — Company Name (2024 – Present)', {
            ...theme,
          }),
          createBulletListBlock(
            [
              'Built reliable web applications and improved page load speed by 35%.',
              'Owned end-to-end architecture, testing, and deployment workflows.',
            ],
            theme
          ),
        ]
      : [
          createParagraphBlock(
            `Add details for ${title} here, or insert tables, bullet lists, and columns inside this section.`,
            theme
          ),
        ]);

  return {
    id: createDesignerId('sec'),
    type: 'section',
    title,
    headingStyle: 'underline',
    sectionSpacing: 6,
    box: {
      marginTop: 6,
      marginBottom: 10,
      paddingTop: 2,
      paddingRight: 2,
      paddingBottom: 2,
      paddingLeft: 2,
      widthPercent: 100,
    },
    titleStyle: {
      fontFamily: theme.fontFamily,
      fontSize: 11.5,
      bold: true,
      italic: false,
      underline: false,
      color: theme.headingColor,
      align: 'left',
      lineHeight: 1.3,
      letterSpacing: 0.6,
    },
    children: defaultChildren,
  };
}

export function createColumnsBlock(
  columnCount: 2 | 3 = 2,
  widths?: number[],
  theme: DocumentTheme = DEFAULT_THEME,
  initialColumns?: DesignerBlock[][]
): ColumnsBlock {
  const columnWidths =
    widths && widths.length === columnCount
      ? widths
      : columnCount === 3
      ? [33.33, 33.34, 33.33]
      : [50, 50];

  return {
    id: createDesignerId('cols'),
    type: 'columns',
    columnCount,
    columnWidths,
    gapPx: 14,
    box: {
      marginTop: 6,
      marginBottom: 10,
      widthPercent: 100,
    },
    columns: Array.from({ length: columnCount }, (_, idx) => ({
      id: createDesignerId('col'),
      padding: 6,
      backgroundColor: '',
      borderColor: '',
      borderWidth: 0,
      blocks: initialColumns?.[idx] || [
        createParagraphBlock(
          idx === 0
            ? 'Left column content — edit text or drag elements here.'
            : idx === 1
            ? 'Right column content — edit text or drag elements here.'
            : 'Third column content — edit text or drag elements here.',
          theme
        ),
      ],
    })),
  };
}

/**
 * 1. Blank Canvas Document — clean empty editable A4 page
 */
export function createBlankCustomDocument(title = 'Custom Resume'): CustomDocument {
  const now = new Date().toISOString();
  return {
    id: createDesignerId('doc'),
    title,
    version: 1,
    pages: [
      {
        id: createDesignerId('page'),
        blocks: [],
      },
    ],
    pageSettings: { ...DEFAULT_PAGE_SETTINGS },
    theme: { ...DEFAULT_THEME },
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * 2. Convert any of the 12 existing professional templates into a fully editable CustomDocument
 *    without modifying the original template.
 */
export function createCustomDocumentFromTemplate(
  templateId: TemplateType,
  title: string,
  user?: UserProfile | null
): CustomDocument {
  const baseData = getDemoDataForTemplate(templateId);
  const fullName = user?.name || baseData.fullName || 'Your Name';
  const jobTitle = user?.title || baseData.jobTitle || 'Software Engineer';
  const email = user?.email || baseData.email || 'email@example.com';
  const phone = user?.phone || baseData.phone || '+1 (555) 000-0000';
  const location = user?.location || baseData.location || 'City, Country';
  const linkedin = user?.linkedin || baseData.linkedin || '';
  const github = user?.github || baseData.github || '';

  const theme: DocumentTheme =
    templateId === 'ui-frontend' || templateId === 'mobile'
      ? {
          ...DEFAULT_THEME,
          primaryColor: '#1e3a5f',
          accentColor: '#2563eb',
          headingColor: '#1e3a5f',
        }
      : { ...DEFAULT_THEME };

  const contactLine = [location, phone, email, linkedin, github]
    .filter(Boolean)
    .join(' | ');

  const blocks: DesignerBlock[] = [];

  // Header
  const nameBlock = createHeadingBlock(fullName, 1, theme);
  nameBlock.textStyle.align = templateId === 'sde' || templateId === 'backend' ? 'center' : 'left';
  blocks.push(nameBlock);

  const roleBlock = createTextBlock(jobTitle, theme);
  roleBlock.textStyle.fontSize = 11;
  roleBlock.textStyle.italic = true;
  roleBlock.textStyle.align = nameBlock.textStyle.align;
  blocks.push(roleBlock);

  const contactBlock = createTextBlock(contactLine, theme);
  contactBlock.textStyle.fontSize = 9;
  contactBlock.textStyle.align = nameBlock.textStyle.align;
  blocks.push(contactBlock);

  blocks.push(createDividerBlock(theme));

  // Summary
  if (baseData.summary || user?.bio) {
    blocks.push(
      createSectionBlock('Professional Summary', theme, [
        createParagraphBlock(user?.bio || baseData.summary, theme),
      ])
    );
  }

  // Skills
  if (baseData.skills?.length) {
    blocks.push(
      createSectionBlock('Technical Skills', theme, [
        createParagraphBlock(baseData.skills.join(' · '), theme),
      ])
    );
  }

  // Experience
  if (baseData.experiences?.length) {
    const expChildren: DesignerBlock[] = [];
    baseData.experiences.slice(0, 2).forEach((exp) => {
      const header = createTextBlock(
        `${exp.jobTitle} — ${exp.company} (${exp.startDate} – ${exp.current ? 'Present' : exp.endDate})`,
        theme
      );
      header.textStyle.bold = true;
      header.textStyle.fontSize = 10;
      expChildren.push(header);

      const bullets = (exp.description || '')
        .split('\n')
        .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
        .filter(Boolean);
      if (bullets.length > 0) {
        expChildren.push(createBulletListBlock(bullets, theme));
      }
    });
    blocks.push(createSectionBlock('Work Experience', theme, expChildren));
  }

  // Education Table
  if (baseData.education?.length) {
    const eduRows = baseData.education.map((edu) => [
      edu.degree || 'Degree',
      edu.institution || 'University',
      edu.graduationDate || 'Year',
      edu.gpa ? `GPA ${edu.gpa}` : 'Completed',
    ]);
    blocks.push(
      createSectionBlock('Education', theme, [
        createTableBlock(eduRows.length + 1, 4, {
          headers: ['Qualification', 'Institution', 'Year', 'Result'],
          bodyRows: eduRows,
          theme,
        }),
      ])
    );
  }

  // Projects
  if (baseData.projects?.length) {
    const projRows = baseData.projects.slice(0, 2).map((p) => [
      p.title,
      Array.isArray(p.technologies) ? p.technologies.join(', ') : p.technologies || '',
      (p.description || '').replace(/\n/g, ' '),
    ]);
    blocks.push(
      createSectionBlock('Projects', theme, [
        createTableBlock(projRows.length + 1, 3, {
          headers: ['Project', 'Technologies', 'Description'],
          bodyRows: projRows,
          theme,
        }),
      ])
    );
  }

  const now = new Date().toISOString();
  return {
    id: createDesignerId('doc'),
    title,
    version: 1,
    pages: [{ id: createDesignerId('page'), blocks }],
    pageSettings: { ...DEFAULT_PAGE_SETTINGS },
    theme,
    createdAt: now,
    updatedAt: now,
  };
}

export function cloneDocumentForNewResume(
  templateDoc: CustomDocument,
  newTitle: string
): CustomDocument {
  const cloned = JSON.parse(JSON.stringify(templateDoc)) as CustomDocument;
  const now = new Date().toISOString();
  return {
    ...cloned,
    id: createDesignerId('doc'),
    title: newTitle,
    createdAt: now,
    updatedAt: now,
  };
}
