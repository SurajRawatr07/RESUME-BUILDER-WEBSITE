import { CustomDocument, SavedCustomTemplate } from '@/types/customDesigner';
import { createDesignerId } from './customDesignerTemplates';

const CUSTOM_TEMPLATES_PREFIX = 'resumecraft_custom_templates_';

function getStorageKey(userId: string): string {
  return `${CUSTOM_TEMPLATES_PREFIX}${userId || 'local'}`;
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[customDesignerStorage] Failed to persist ${key}:`, err);
  }
}

export const customTemplateStorage = {
  getAll(userId: string): SavedCustomTemplate[] {
    try {
      const raw = localStorage.getItem(getStorageKey(userId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return [...parsed].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    } catch (err) {
      console.warn('[customDesignerStorage] Failed to read saved templates:', err);
      return [];
    }
  },

  saveTemplate(
    userId: string,
    name: string,
    document: CustomDocument,
    description?: string
  ): SavedCustomTemplate {
    const existing = this.getAll(userId);
    const now = new Date().toISOString();
    const deepCopyDoc = JSON.parse(JSON.stringify(document)) as CustomDocument;

    const record: SavedCustomTemplate = {
      id: createDesignerId('ctpl'),
      userId,
      name: name.trim() || 'Untitled Template',
      description: description?.trim() || '',
      document: {
        ...deepCopyDoc,
        title: name.trim() || deepCopyDoc.title,
      },
      createdAt: now,
      updatedAt: now,
    };

    const next = [record, ...existing];
    safeWrite(getStorageKey(userId), next);
    return record;
  },

  renameTemplate(userId: string, templateId: string, newName: string): SavedCustomTemplate[] {
    const clean = newName.trim();
    const existing = this.getAll(userId);
    if (!clean) return existing;

    const now = new Date().toISOString();
    const next = existing.map((tpl) =>
      tpl.id === templateId
        ? {
            ...tpl,
            name: clean,
            document: { ...tpl.document, title: clean },
            updatedAt: now,
          }
        : tpl
    );
    safeWrite(getStorageKey(userId), next);
    return next;
  },

  duplicateTemplate(userId: string, templateId: string): SavedCustomTemplate | null {
    const existing = this.getAll(userId);
    const target = existing.find((t) => t.id === templateId);
    if (!target) return null;

    const now = new Date().toISOString();
    const copy: SavedCustomTemplate = {
      ...JSON.parse(JSON.stringify(target)),
      id: createDesignerId('ctpl'),
      name: `${target.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    const next = [copy, ...existing];
    safeWrite(getStorageKey(userId), next);
    return copy;
  },

  deleteTemplate(userId: string, templateId: string): SavedCustomTemplate[] {
    const existing = this.getAll(userId);
    const next = existing.filter((t) => t.id !== templateId);
    safeWrite(getStorageKey(userId), next);
    return next;
  },
};
