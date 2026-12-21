import CryptoJS from 'crypto-js';
import { ResumeData, TemplateType } from '@/types/resume';
import { CustomDocument } from '@/types/customDesigner';
import { calculateATSScore } from './atsEngine';
import { BASE_DEMO_DATA, getDemoDataForTemplate } from '@/data/demoResumeData';

export interface UserProfile {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  avatar?: string;
  phone?: string;
  location?: string;
  title?: string;
  bio?: string;
  skills?: string[];
  linkedin?: string;
  github?: string;
  portfolio?: string;
  totalResumes?: number;
  latestResume?: string;
  lastUpdated?: string;
  templatesUsed?: string[];
  createdAt?: string;
}

export interface ApiResume {
  _id: string;
  id?: string;
  userId: string;
  title: string;
  selectedTemplate: TemplateType;
  atsScore?: number;
  lastAtsAnalysis?: {
    score: number;
    targetJobTitle: string;
    analyzedAt: string;
    status: string;
  };
  resumeData: ResumeData;
  editorMode?: 'template' | 'custom';
  customDocument?: CustomDocument;
  createdAt: string;
  updatedAt: string;
}

interface StoredUser extends UserProfile {
  passwordSalt?: string;
  passwordHash?: string;
  // Legacy plain-text field stripped & migrated automatically on read
  password?: string;
}

// Storage keys for Frontend-Only persistence
const STORAGE_KEYS = {
  USERS: 'resumecraft_local_users',
  CURRENT_USER: 'resumecraft_local_current_user',
  RESUMES_PREFIX: 'resumecraft_local_resumes_',
};

function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

function generateSalt(): string {
  return CryptoJS.lib.WordArray.random(16).toString();
}

function hashPassword(password: string, salt: string): string {
  return CryptoJS.SHA256(`${salt}:${password}`).toString();
}

function sanitizeUser(user: StoredUser): UserProfile {
  const { password: _p, passwordHash: _h, passwordSalt: _s, ...safeProfile } = user;
  void _p;
  void _h;
  void _s;
  return safeProfile;
}

function getStoredUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USERS);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Migrate any legacy plain-text password records immediately
    let mutated = false;
    const migrated: StoredUser[] = parsed.map((u: StoredUser) => {
      if (u && typeof u.password === 'string' && u.password.length > 0) {
        const salt = generateSalt();
        const hash = hashPassword(u.password, salt);
        const { password: _removed, ...rest } = u;
        void _removed;
        mutated = true;
        return {
          ...rest,
          passwordSalt: salt,
          passwordHash: hash,
        };
      }
      return u;
    });

    if (mutated) {
      saveStoredUsers(migrated);
    }

    return migrated;
  } catch {
    return [];
  }
}

function saveStoredUsers(users: StoredUser[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  } catch (err) {
    console.warn('[LocalStorage] Failed to persist users:', err);
  }
}

function getCurrentUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as StoredUser;
    if (parsed && parsed.id === 'usr-demo-1') {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      return null;
    }
    if (!parsed || !parsed.id) return null;

    // Ensure sensitive fields are never persisted in CURRENT_USER
    if (parsed.password || parsed.passwordHash || parsed.passwordSalt) {
      const clean = sanitizeUser(parsed);
      setCurrentUser(clean);
      return clean;
    }
    return sanitizeUser(parsed);
  } catch {
    return null;
  }
}

function setCurrentUser(user: UserProfile | null): void {
  try {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    } else {
      localStorage.setItem(
        STORAGE_KEYS.CURRENT_USER,
        JSON.stringify(sanitizeUser(user as StoredUser))
      );
    }
  } catch (err) {
    console.warn('[LocalStorage] Failed to set current user:', err);
  }
}

function getUserResumes(userId: string): ApiResume[] {
  try {
    const key = `${STORAGE_KEYS.RESUMES_PREFIX}${userId}`;
    const raw = localStorage.getItem(key);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...parsed].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch {
    return [];
  }
}

function saveUserResumes(userId: string, resumes: ApiResume[]): void {
  try {
    const key = `${STORAGE_KEYS.RESUMES_PREFIX}${userId}`;
    localStorage.setItem(key, JSON.stringify(resumes));
  } catch (err) {
    console.warn('[LocalStorage] Failed to persist resumes:', err);
  }
}

function syncUserResumeStats(userId: string, resumes: ApiResume[]): void {
  const users = getStoredUsers();
  const idx = users.findIndex((u) => u.id === userId || u._id === userId);
  const templatesUsed = Array.from(new Set(resumes.map((r) => r.selectedTemplate)));
  const latest = resumes[0];
  const stats = {
    totalResumes: resumes.length,
    latestResume: latest ? latest.title : '',
    lastUpdated: latest ? latest.updatedAt : '',
    templatesUsed,
  };

  if (idx >= 0) {
    users[idx] = { ...users[idx], ...stats };
    saveStoredUsers(users);
  }

  const current = getCurrentUser();
  if (current && (current.id === userId || current._id === userId)) {
    setCurrentUser({ ...current, ...stats });
  }
}

function buildStarterResumeData(template: TemplateType, user: UserProfile | null): ResumeData {
  const rawBase = getDemoDataForTemplate(template) || BASE_DEMO_DATA;
  const base: ResumeData = JSON.parse(JSON.stringify(rawBase));
  if (!user) return base;

  return {
    ...base,
    fullName: user.name || base.fullName,
    email: user.email || base.email,
    phone: user.phone || base.phone,
    location: user.location || base.location,
    jobTitle: user.title || base.jobTitle,
    linkedin: user.linkedin || base.linkedin,
    github: user.github || base.github,
    portfolio: user.portfolio || base.portfolio,
    summary: user.bio ? user.bio : base.summary,
  };
}

/**
 * Frontend-Only API Client
 * Persists local browser user accounts (with salted SHA-256 password hashes)
 * and user-scoped resume data in localStorage.
 */
class ApiClient {
  auth = {
    register: async (payload: {
      name: string;
      email: string;
      password: string;
      confirmPassword?: string;
    }) => {
      const trimmedEmail = payload.email.trim().toLowerCase();
      const trimmedName = payload.name.trim();

      if (!trimmedEmail || !payload.password || !trimmedName) {
        throw new Error('Please provide name, email, and password.');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        throw new Error('Please enter a valid email address.');
      }

      if (payload.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      if (payload.confirmPassword && payload.password !== payload.confirmPassword) {
        throw new Error('Passwords do not match.');
      }

      const users = getStoredUsers();
      const existing = users.find((u) => u.email.toLowerCase() === trimmedEmail);
      if (existing) {
        throw new Error('An account with this email address already exists. Please log in.');
      }

      const userId = generateId('usr');
      const salt = generateSalt();
      const passHash = hashPassword(payload.password, salt);

      const newStoredUser: StoredUser = {
        id: userId,
        _id: userId,
        name: trimmedName,
        email: trimmedEmail,
        passwordSalt: salt,
        passwordHash: passHash,
        title: '',
        phone: '',
        location: '',
        bio: '',
        avatar: '',
        skills: [],
        linkedin: '',
        github: '',
        portfolio: '',
        totalResumes: 0,
        latestResume: '',
        lastUpdated: '',
        templatesUsed: [],
        createdAt: new Date().toISOString(),
      };

      users.push(newStoredUser);
      saveStoredUsers(users);
      saveUserResumes(userId, []);

      const safeUser = sanitizeUser(newStoredUser);
      setCurrentUser(safeUser);

      return {
        success: true,
        user: safeUser,
        token: 'local-session-active',
        message: 'Account created successfully!',
      };
    },

    login: async (payload: { email: string; password: string }) => {
      const trimmedEmail = payload.email.trim().toLowerCase();
      const users = getStoredUsers();
      const user = users.find((u) => u.email.toLowerCase() === trimmedEmail);

      if (!user) {
        throw new Error(
          'Invalid email or password. Please verify your credentials and try again.'
        );
      }

      if (user.passwordSalt && user.passwordHash) {
        const candidateHash = hashPassword(payload.password, user.passwordSalt);
        if (candidateHash !== user.passwordHash) {
          throw new Error(
            'Invalid email or password. Please verify your credentials and try again.'
          );
        }
      } else {
        throw new Error(
          'Invalid email or password. Please verify your credentials and try again.'
        );
      }

      const safeUser = sanitizeUser(user);
      const resumes = getUserResumes(safeUser.id || '');
      const hydratedUser: UserProfile = {
        ...safeUser,
        totalResumes: resumes.length,
        latestResume: resumes[0]?.title || '',
        lastUpdated: resumes[0]?.updatedAt || '',
        templatesUsed: Array.from(new Set(resumes.map((r) => r.selectedTemplate))),
      };

      setCurrentUser(hydratedUser);

      return {
        success: true,
        user: hydratedUser,
        token: 'local-session-active',
        message: 'Logged in successfully!',
      };
    },

    logout: async () => {
      setCurrentUser(null);
      return { success: true };
    },

    getMe: async () => {
      const user = getCurrentUser();
      if (!user || !user.id) {
        return { success: false, user: null };
      }
      const resumes = getUserResumes(user.id);
      const hydrated: UserProfile = {
        ...user,
        totalResumes: resumes.length,
        latestResume: resumes[0]?.title || '',
        lastUpdated: resumes[0]?.updatedAt || '',
        templatesUsed: Array.from(new Set(resumes.map((r) => r.selectedTemplate))),
      };
      return { success: true, user: hydrated };
    },

    updateProfile: async (data: Partial<UserProfile>) => {
      const current = getCurrentUser();
      if (!current || !current.id) {
        throw new Error('No user session active.');
      }

      const users = getStoredUsers();
      const userIndex = users.findIndex((u) => u.id === current.id || u._id === current.id);

      const nextEmail =
        data.email !== undefined ? data.email.trim().toLowerCase() : current.email;
      if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
        throw new Error('Please enter a valid email address.');
      }

      const duplicateEmail = users.find(
        (u) => u.email.toLowerCase() === nextEmail && u.id !== current.id
      );
      if (duplicateEmail) {
        throw new Error('That email address is already in use by another local account.');
      }

      const existingStored = userIndex >= 0 ? users[userIndex] : ({ ...current } as StoredUser);
      const mergedStored: StoredUser = {
        ...existingStored,
        ...data,
        id: current.id,
        _id: current._id || current.id,
        email: nextEmail,
        name: data.name !== undefined ? data.name.trim() : current.name,
      };

      // Never allow external payload to overwrite password hashes directly here
      mergedStored.passwordSalt = existingStored.passwordSalt;
      mergedStored.passwordHash = existingStored.passwordHash;
      delete mergedStored.password;

      if (userIndex >= 0) {
        users[userIndex] = mergedStored;
      } else {
        users.push(mergedStored);
      }

      saveStoredUsers(users);
      const safeUser = sanitizeUser(mergedStored);
      setCurrentUser(safeUser);

      return {
        success: true,
        user: safeUser,
        message: 'Profile updated successfully.',
      };
    },

    changePassword: async (payload: { currentPassword: string; newPassword: string }) => {
      const current = getCurrentUser();
      if (!current || !current.id) {
        throw new Error('Please sign in to change your password.');
      }

      if (!payload.currentPassword || !payload.newPassword) {
        throw new Error('Please enter both your current password and a new password.');
      }

      if (payload.newPassword.length < 6) {
        throw new Error('New password must be at least 6 characters long.');
      }

      const users = getStoredUsers();
      const userIndex = users.findIndex((u) => u.id === current.id || u._id === current.id);
      if (userIndex === -1) {
        throw new Error('Local account record not found.');
      }

      const stored = users[userIndex];
      if (!stored.passwordSalt || !stored.passwordHash) {
        throw new Error('Password authentication is not configured for this local account.');
      }

      const currentHash = hashPassword(payload.currentPassword, stored.passwordSalt);
      if (currentHash !== stored.passwordHash) {
        throw new Error('Current password is incorrect.');
      }

      const newSalt = generateSalt();
      const newHash = hashPassword(payload.newPassword, newSalt);

      users[userIndex] = {
        ...stored,
        passwordSalt: newSalt,
        passwordHash: newHash,
      };
      delete users[userIndex].password;
      saveStoredUsers(users);

      return {
        success: true,
        message: 'Password updated successfully.',
      };
    },
  };

  resumes = {
    getAll: async () => {
      const user = getCurrentUser();
      if (!user || !user.id) {
        return {
          success: true,
          resumes: [],
        };
      }
      const resumes = getUserResumes(user.id);
      return {
        success: true,
        resumes,
      };
    },

    getById: async (id: string) => {
      const user = getCurrentUser();
      if (!user || !user.id) {
        throw new Error('Please sign in to access your resumes.');
      }
      const resumes = getUserResumes(user.id);
      const found = resumes.find((r) => r._id === id || r.id === id);

      if (!found) {
        throw new Error('Resume not found.');
      }

      return {
        success: true,
        resume: found,
      };
    },

    create: async (data: {
      title?: string;
      selectedTemplate?: string;
      atsScore?: number;
      resumeData?: ResumeData;
      editorMode?: 'template' | 'custom';
      customDocument?: CustomDocument;
    }) => {
      const user = getCurrentUser();
      if (!user || !user.id) {
        throw new Error('Please sign in to create a resume.');
      }

      const userId = user.id;
      const resumes = getUserResumes(userId);
      const template = (data.selectedTemplate as TemplateType) || 'frontend';
      const resumeId = generateId('res');
      const freshResumeData: ResumeData = data.resumeData
        ? JSON.parse(JSON.stringify(data.resumeData))
        : buildStarterResumeData(template, user);

      const now = new Date().toISOString();
      const newResume: ApiResume = {
        _id: resumeId,
        id: resumeId,
        userId,
        title: data.title?.trim() || 'Untitled Resume',
        selectedTemplate: template,
        atsScore: data.atsScore,
        resumeData: freshResumeData,
        editorMode: data.editorMode || 'template',
        customDocument: data.customDocument
          ? JSON.parse(JSON.stringify(data.customDocument))
          : undefined,
        createdAt: now,
        updatedAt: now,
      };

      const updatedResumes = [newResume, ...resumes];
      saveUserResumes(userId, updatedResumes);
      syncUserResumeStats(userId, updatedResumes);

      return {
        success: true,
        resume: newResume,
        message: 'Resume created successfully.',
      };
    },

    update: async (
      id: string,
      data: {
        title?: string;
        selectedTemplate?: string;
        atsScore?: number;
        resumeData?: ResumeData;
        editorMode?: 'template' | 'custom';
        customDocument?: CustomDocument;
      }
    ) => {
      const user = getCurrentUser();
      if (!user || !user.id) {
        throw new Error('Please sign in to update resumes.');
      }
      const userId = user.id;
      const resumes = getUserResumes(userId);

      const index = resumes.findIndex((r) => r._id === id || r.id === id);
      if (index === -1) {
        throw new Error('Resume not found.');
      }

      const existing = resumes[index];
      const resumeData = data.resumeData || existing.resumeData;
      const atsScore = data.atsScore !== undefined ? data.atsScore : existing.atsScore;
      const nextTitle =
        data.title !== undefined && data.title.trim().length > 0
          ? data.title.trim()
          : existing.title;

      const updatedCustomDocument =
        data.customDocument !== undefined
          ? JSON.parse(JSON.stringify(data.customDocument))
          : existing.customDocument;
      if (updatedCustomDocument && nextTitle) {
        updatedCustomDocument.title = nextTitle;
      }

      const updatedResume: ApiResume = {
        ...existing,
        title: nextTitle,
        selectedTemplate: (data.selectedTemplate as TemplateType) || existing.selectedTemplate,
        atsScore,
        resumeData,
        editorMode: data.editorMode || existing.editorMode || 'template',
        customDocument: updatedCustomDocument,
        updatedAt: new Date().toISOString(),
      };

      const nextList = [...resumes];
      nextList[index] = updatedResume;
      const sorted = nextList.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      saveUserResumes(userId, sorted);
      syncUserResumeStats(userId, sorted);

      return {
        success: true,
        resume: updatedResume,
        message: 'Resume saved successfully.',
      };
    },

    duplicate: async (id: string) => {
      const user = getCurrentUser();
      if (!user || !user.id) {
        throw new Error('Please sign in to duplicate resumes.');
      }
      const userId = user.id;
      const resumes = getUserResumes(userId);

      const existing = resumes.find((r) => r._id === id || r.id === id);
      if (!existing) {
        throw new Error('Resume not found.');
      }

      const dupId = generateId('res');
      const now = new Date().toISOString();
      const dupTitle = `${existing.title} (Copy)`;
      const dupCustomDoc = existing.customDocument
        ? {
            ...JSON.parse(JSON.stringify(existing.customDocument)),
            id: generateId('doc'),
            title: dupTitle,
            createdAt: now,
            updatedAt: now,
          }
        : undefined;

      const duplicatedResume: ApiResume = {
        ...existing,
        _id: dupId,
        id: dupId,
        title: dupTitle,
        resumeData: JSON.parse(JSON.stringify(existing.resumeData)),
        editorMode: existing.editorMode || 'template',
        customDocument: dupCustomDoc,
        createdAt: now,
        updatedAt: now,
      };

      const updatedResumes = [duplicatedResume, ...resumes];
      saveUserResumes(userId, updatedResumes);
      syncUserResumeStats(userId, updatedResumes);

      return {
        success: true,
        resume: duplicatedResume,
        message: 'Resume duplicated successfully.',
      };
    },

    delete: async (id: string) => {
      const user = getCurrentUser();
      if (!user || !user.id) {
        throw new Error('Please sign in to delete resumes.');
      }
      const userId = user.id;
      const resumes = getUserResumes(userId);

      const filtered = resumes.filter((r) => r._id !== id && r.id !== id);
      saveUserResumes(userId, filtered);
      syncUserResumeStats(userId, filtered);

      return {
        success: true,
        message: 'Resume deleted successfully.',
      };
    },
  };

  ats = {
    analyze: async (data: {
      resumeData: ResumeData;
      targetRole?: string;
      jobDescription?: string;
    }) => {
      const result = calculateATSScore(
        data.resumeData,
        data.targetRole,
        data.jobDescription
      );
      return {
        success: true,
        data: result,
      };
    },
  };
}

export const api = new ApiClient();
