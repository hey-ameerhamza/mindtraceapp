'use client';

import { create } from 'zustand';
import {
  AIConfig,
  ExplainBackAttempt,
  LocalProfile,
  NavTab,
  QuizAttempt,
  StudyDocument,
} from '@/types/mindtrace';
import { localDB } from '@/lib/storage/indexed-db';

interface MindTraceState {
  profiles: LocalProfile[];
  activeProfile: LocalProfile | null;
  activeTab: NavTab;
  selectedDocumentId: string | null;
  selectedTopic: string | null;

  // Profile-scoped study data
  documents: StudyDocument[];
  explainBacks: ExplainBackAttempt[];
  quizzes: QuizAttempt[];

  // In-memory BYOK credentials ONLY (never persisted to storage)
  aiConfig: AIConfig;

  // Toast feedback
  notification: { type: 'success' | 'error'; message: string } | null;

  // Actions
  notify: (type: 'success' | 'error', message: string) => void;
  clearNotification: () => void;
  setActiveTab: (tab: NavTab) => void;
  setSelectedDocumentId: (id: string | null) => void;
  setSelectedTopic: (topic: string | null) => void;

  loadProfiles: () => Promise<void>;
  createProfile: (username: string, displayName: string) => Promise<void>;
  selectProfile: (username: string) => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  updateTheme: (theme: 'light' | 'warm') => Promise<void>;
  logoutProfile: () => void;
  deleteActiveProfile: () => Promise<void>;
  clearActiveStudyHistory: () => Promise<void>;

  refreshProfileData: () => Promise<void>;
  setAIConfig: (partial: Partial<AIConfig>) => void;
  clearAPIKey: () => void;
}

const DEFAULT_AI_CONFIG: AIConfig = {
  provider: 'gemini',
  apiKey: '',
  modelId: 'gemini-2.5-flash',
  customBaseUrl: '',
  isVerified: false,
};

export const useMindTraceStore = create<MindTraceState>((set, get) => ({
  profiles: [],
  activeProfile: null,
  activeTab: 'dashboard',
  selectedDocumentId: null,
  selectedTopic: null,

  documents: [],
  explainBacks: [],
  quizzes: [],

  aiConfig: { ...DEFAULT_AI_CONFIG },
  notification: null,

  notify: (type, message) => {
    set({ notification: { type, message } });
    setTimeout(() => {
      set((state) => (state.notification?.message === message ? { notification: null } : state));
    }, 4500);
  },

  clearNotification: () => set({ notification: null }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedDocumentId: (id) => set({ selectedDocumentId: id }),
  setSelectedTopic: (topic) => set({ selectedTopic: topic }),

  loadProfiles: async () => {
    const profiles = await localDB.getProfiles();
    set({ profiles });
  },

  createProfile: async (rawUsername, rawDisplayName) => {
    const username = rawUsername.trim().toLowerCase();
    const displayName = rawDisplayName.trim();

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      throw new Error('Username must be 3–20 characters using letters, numbers, or underscores.');
    }
    if (!displayName) {
      throw new Error('Display name is required.');
    }

    const existing = await localDB.getProfiles();
    if (existing.some((p) => p.username === username)) {
      throw new Error(`Username "@${username}" already exists in this browser.`);
    }

    const newProfile: LocalProfile = {
      username,
      displayName,
      createdAt: new Date().toISOString(),
      theme: 'warm',
    };

    await localDB.saveProfile(newProfile);
    set({
      profiles: [...existing, newProfile],
      activeProfile: newProfile,
      documents: [],
      explainBacks: [],
      quizzes: [],
      activeTab: 'dashboard',
      aiConfig: { ...DEFAULT_AI_CONFIG },
    });
  },

  selectProfile: async (username) => {
    const profiles = await localDB.getProfiles();
    const target = profiles.find((p) => p.username === username);
    if (!target) throw new Error('Profile not found.');

    const [documents, explainBacks, quizzes] = await Promise.all([
      localDB.getDocuments(username),
      localDB.getExplainBacks(username),
      localDB.getQuizzes(username),
    ]);

    set({
      profiles,
      activeProfile: target,
      documents,
      explainBacks,
      quizzes,
      selectedDocumentId: documents[0]?.id ?? null,
      selectedTopic: null,
      activeTab: 'dashboard',
      // Clear any previous session's in-memory API key on profile switch
      aiConfig: { ...DEFAULT_AI_CONFIG },
    });
  },

  updateDisplayName: async (displayName) => {
    const { activeProfile } = get();
    if (!activeProfile || !displayName.trim()) return;
    const updated = { ...activeProfile, displayName: displayName.trim() };
    await localDB.saveProfile(updated);
    const profiles = await localDB.getProfiles();
    set({ activeProfile: updated, profiles });
  },

  updateTheme: async (theme) => {
    const { activeProfile } = get();
    if (!activeProfile) return;
    const updated = { ...activeProfile, theme };
    await localDB.saveProfile(updated);
    const profiles = await localDB.getProfiles();
    set({ activeProfile: updated, profiles });
  },

  logoutProfile: () => {
    // Wipe in-memory credentials when session ends
    set({
      activeProfile: null,
      documents: [],
      explainBacks: [],
      quizzes: [],
      selectedDocumentId: null,
      selectedTopic: null,
      aiConfig: { ...DEFAULT_AI_CONFIG },
    });
  },

  deleteActiveProfile: async () => {
    const { activeProfile } = get();
    if (!activeProfile) return;
    await localDB.deleteProfileAndData(activeProfile.username);
    const profiles = await localDB.getProfiles();
    set({
      profiles,
      activeProfile: null,
      documents: [],
      explainBacks: [],
      quizzes: [],
      selectedDocumentId: null,
      aiConfig: { ...DEFAULT_AI_CONFIG },
    });
  },

  clearActiveStudyHistory: async () => {
    const { activeProfile } = get();
    if (!activeProfile) return;
    await localDB.clearStudyHistory(activeProfile.username);
    set({ explainBacks: [], quizzes: [] });
  },

  refreshProfileData: async () => {
    const { activeProfile } = get();
    if (!activeProfile) return;
    const [documents, explainBacks, quizzes] = await Promise.all([
      localDB.getDocuments(activeProfile.username),
      localDB.getExplainBacks(activeProfile.username),
      localDB.getQuizzes(activeProfile.username),
    ]);
    set({ documents, explainBacks, quizzes });
  },

  setAIConfig: (partial) =>
    set((state) => ({
      aiConfig: { ...state.aiConfig, ...partial },
    })),

  clearAPIKey: () =>
    set((state) => ({
      aiConfig: {
        ...state.aiConfig,
        apiKey: '',
        isVerified: false,
      },
    })),
}));