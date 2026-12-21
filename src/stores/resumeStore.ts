import { create } from 'zustand';
import { ResumeData, TemplateType, normalizeTemplateId } from '../types/resume';
import { CustomDocument } from '../types/customDesigner';
import { BASE_DEMO_DATA } from '@/data/demoResumeData';
import { api, ApiResume } from '@/lib/api';

interface ResumeStore {
  currentResumeId: string | null;
  currentResumeTitle: string;
  resumeData: ResumeData;
  selectedTemplate: TemplateType;
  savedResumes: ApiResume[];
  isLoadingResumes: boolean;
  isSaving: boolean;
  lastSavedAt: string | null;
  atsScore: number | null;

  // Actions
  setResumeData: (data: Partial<ResumeData>) => void;
  setSelectedTemplate: (template: TemplateType) => void;
  setCurrentResumeTitle: (title: string) => void;
  resetResume: () => void;
  clearStoreOnLogout: () => void;

  // Storage Async Actions
  fetchUserResumes: () => Promise<ApiResume[]>;
  selectResumeToEdit: (resume: ApiResume) => void;
  loadResumeById: (id: string) => Promise<boolean>;
  createNewResume: (title?: string, template?: TemplateType) => Promise<ApiResume | null>;
  createCustomResume: (title: string, customDocument: CustomDocument) => Promise<ApiResume | null>;
  saveCurrentResume: () => Promise<boolean>;
  renameResume: (id: string, newTitle: string) => Promise<boolean>;
  duplicateResume: (id: string) => Promise<ApiResume | null>;
  deleteResume: (id: string) => Promise<boolean>;
}

export const initialResumeData: ResumeData = {
  ...BASE_DEMO_DATA,
};

let autoSaveTimeout: ReturnType<typeof setTimeout> | null = null;

function clearAutoSaveTimer() {
  if (autoSaveTimeout) {
    clearTimeout(autoSaveTimeout);
    autoSaveTimeout = null;
  }
}

export const useResumeStore = create<ResumeStore>()((set, get) => ({
  currentResumeId: null,
  currentResumeTitle: 'My Resume',
  resumeData: initialResumeData,
  selectedTemplate: 'frontend',
  savedResumes: [],
  isLoadingResumes: false,
  isSaving: false,
  lastSavedAt: null,
  atsScore: null,

  setResumeData: (data) => {
    set((state) => ({
      resumeData: { ...state.resumeData, ...data },
    }));

    if (get().currentResumeId) {
      clearAutoSaveTimer();
      autoSaveTimeout = setTimeout(() => {
        get().saveCurrentResume();
      }, 600);
    }
  },

  setSelectedTemplate: (template) => {
    const norm = normalizeTemplateId(template);
    set({ selectedTemplate: norm });

    if (get().currentResumeId) {
      clearAutoSaveTimer();
      autoSaveTimeout = setTimeout(() => {
        get().saveCurrentResume();
      }, 500);
    }
  },

  setCurrentResumeTitle: (title) => {
    set({ currentResumeTitle: title });

    if (get().currentResumeId) {
      clearAutoSaveTimer();
      autoSaveTimeout = setTimeout(() => {
        get().saveCurrentResume();
      }, 500);
    }
  },

  resetResume: () => {
    clearAutoSaveTimer();
    set({
      currentResumeId: null,
      currentResumeTitle: 'My Resume',
      resumeData: initialResumeData,
      selectedTemplate: 'frontend',
      atsScore: null,
      lastSavedAt: null,
    });
  },

  clearStoreOnLogout: () => {
    clearAutoSaveTimer();
    set({
      currentResumeId: null,
      currentResumeTitle: 'My Resume',
      resumeData: initialResumeData,
      selectedTemplate: 'frontend',
      savedResumes: [],
      isLoadingResumes: false,
      isSaving: false,
      lastSavedAt: null,
      atsScore: null,
    });
  },

  fetchUserResumes: async () => {
    set({ isLoadingResumes: true });
    try {
      const res = await api.resumes.getAll();
      if (res.success && Array.isArray(res.resumes)) {
        set({ savedResumes: res.resumes });

        const currentId = get().currentResumeId;
        const exists = res.resumes.some((r) => String(r._id) === String(currentId));
        if (!exists && res.resumes.length === 0) {
          set({
            currentResumeId: null,
            currentResumeTitle: 'My Resume',
            atsScore: null,
            lastSavedAt: null,
          });
        }

        return res.resumes;
      }
      return [];
    } catch (err) {
      console.error('[Store] Failed to fetch resumes:', err);
      return [];
    } finally {
      set({ isLoadingResumes: false });
    }
  },

  selectResumeToEdit: (resume: ApiResume) => {
    clearAutoSaveTimer();
    const template = normalizeTemplateId(resume.selectedTemplate || 'frontend');
    const resumeData = resume.resumeData || initialResumeData;

    set({
      currentResumeId: String(resume._id),
      currentResumeTitle: resume.title || 'My Resume',
      selectedTemplate: template,
      resumeData,
      atsScore: resume.lastAtsAnalysis?.score ?? resume.atsScore ?? null,
      lastSavedAt: resume.updatedAt || new Date().toISOString(),
    });
  },

  loadResumeById: async (id: string) => {
    try {
      const res = await api.resumes.getById(id);
      if (res.success && res.resume) {
        get().selectResumeToEdit(res.resume);
        return true;
      }
      return false;
    } catch (err) {
      console.error(`[Store] Failed to load resume ${id}:`, err);
      return false;
    }
  },

  createNewResume: async (title = 'Untitled Resume', template: TemplateType = 'frontend') => {
    clearAutoSaveTimer();
    set({ isSaving: true });
    try {
      const res = await api.resumes.create({
        title,
        selectedTemplate: template,
        editorMode: 'template',
      });

      if (res.success && res.resume) {
        set((state) => ({
          savedResumes: [res.resume, ...state.savedResumes],
          currentResumeId: String(res.resume._id),
          currentResumeTitle: res.resume.title,
          selectedTemplate: normalizeTemplateId(res.resume.selectedTemplate),
          resumeData: res.resume.resumeData,
          atsScore: null,
          lastSavedAt: res.resume.updatedAt,
        }));
        return res.resume;
      }
      return null;
    } catch (err) {
      console.error('[Store] Failed to create resume:', err);
      return null;
    } finally {
      set({ isSaving: false });
    }
  },

  createCustomResume: async (title: string, customDocument: CustomDocument) => {
    clearAutoSaveTimer();
    set({ isSaving: true });
    try {
      const cleanTitle = title.trim() || customDocument.title || 'Custom Resume';
      const docWithTitle: CustomDocument = {
        ...customDocument,
        title: cleanTitle,
      };
      const res = await api.resumes.create({
        title: cleanTitle,
        selectedTemplate: 'frontend',
        editorMode: 'custom',
        customDocument: docWithTitle,
      });

      if (res.success && res.resume) {
        set((state) => ({
          savedResumes: [res.resume, ...state.savedResumes],
          lastSavedAt: res.resume.updatedAt,
        }));
        return res.resume;
      }
      return null;
    } catch (err) {
      console.error('[Store] Failed to create custom resume:', err);
      return null;
    } finally {
      set({ isSaving: false });
    }
  },

  saveCurrentResume: async () => {
    const { currentResumeId, currentResumeTitle, selectedTemplate, resumeData } = get();
    if (!currentResumeId) {
      const created = await get().createNewResume(currentResumeTitle, selectedTemplate);
      return !!created;
    }

    set({ isSaving: true });
    try {
      const res = await api.resumes.update(currentResumeId, {
        title: currentResumeTitle,
        selectedTemplate,
        resumeData,
      });

      if (res.success && res.resume) {
        set((state) => {
          const updatedList = state.savedResumes
            .map((r) => (String(r._id) === String(currentResumeId) ? res.resume : r))
            .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

          return {
            lastSavedAt: res.resume.updatedAt,
            savedResumes: updatedList,
          };
        });
        return true;
      }
      return false;
    } catch (err) {
      console.error('[Store] Failed to save resume:', err);
      return false;
    } finally {
      set({ isSaving: false });
    }
  },

  renameResume: async (id: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return false;
    try {
      const res = await api.resumes.update(id, { title: trimmed });
      if (res.success && res.resume) {
        set((state) => ({
          savedResumes: state.savedResumes
            .map((r) => (String(r._id) === String(id) ? res.resume : r))
            .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
          ...(String(state.currentResumeId) === String(id)
            ? { currentResumeTitle: res.resume.title }
            : {}),
        }));
        return true;
      }
      return false;
    } catch (err) {
      console.error('[Store] Failed to rename resume:', err);
      return false;
    }
  },

  duplicateResume: async (id: string) => {
    try {
      const res = await api.resumes.duplicate(id);
      if (res.success && res.resume) {
        set((state) => ({
          savedResumes: [res.resume, ...state.savedResumes],
        }));
        return res.resume;
      }
      return null;
    } catch (err) {
      console.error('[Store] Failed to duplicate resume:', err);
      return null;
    }
  },

  deleteResume: async (id: string) => {
    try {
      const res = await api.resumes.delete(id);
      if (res.success) {
        set((state) => {
          const filtered = state.savedResumes.filter((r) => String(r._id) !== String(id));
          const isCurrentDeleted = String(state.currentResumeId) === String(id);
          return {
            savedResumes: filtered,
            ...(isCurrentDeleted && filtered.length > 0
              ? {
                  currentResumeId: String(filtered[0]._id),
                  currentResumeTitle: filtered[0].title,
                  selectedTemplate: normalizeTemplateId(filtered[0].selectedTemplate),
                  resumeData: filtered[0].resumeData,
                  atsScore: filtered[0].lastAtsAnalysis?.score ?? null,
                }
              : isCurrentDeleted
              ? {
                  currentResumeId: null,
                  currentResumeTitle: 'My Resume',
                  resumeData: initialResumeData,
                  atsScore: null,
                }
              : {}),
          };
        });
        return true;
      }
      return false;
    } catch (err) {
      console.error('[Store] Failed to delete resume:', err);
      return false;
    }
  },
}));
