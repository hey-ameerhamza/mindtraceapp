export type AIProviderType = 'gemini' | 'openai' | 'custom';

export interface AIConfig {
  provider: AIProviderType;
  apiKey: string; // Kept strictly in memory; never persisted
  modelId: string;
  customBaseUrl?: string;
  isVerified: boolean;
}

export interface LocalProfile {
  username: string;
  displayName: string;
  createdAt: string;
  theme: 'light' | 'warm';
}

export interface DocumentPage {
  pageNumber: number;
  text: string;
}

export interface StudyDocument {
  id: string;
  profileUsername: string;
  title: string;
  fileName: string;
  uploadedAt: string;
  pageCount: number;
  pages: DocumentPage[];
  extractedTopics: string[];
  status: 'ready' | 'error';
}

export type ConceptMasteryStatus = 'unstudied' | 'needs_revision' | 'understood';

export interface ConceptNode {
  id: string;
  title: string;
  summary: string;
  pageRefs: number[];
  status: ConceptMasteryStatus;
  subtopics: {
    title: string;
    detail: string;
    relation: string;
  }[];
}

export interface ExplainBackEvaluation {
  overallAssessment: string;
  accuracyScore: number;
  coveredConcepts: string[];
  missingConcepts: string[];
  misconceptions: string[];
  strengths: string[];
  improvements: string[];
  followUpQuestion: string;
}

export interface ExplainBackAttempt {
  id: string;
  profileUsername: string;
  documentId: string;
  documentTitle: string;
  topic: string;
  studentExplanation: string;
  evaluation: ExplainBackEvaluation;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  type: 'multiple_choice' | 'true_false' | 'short_answer';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  pageReference?: number;
}

export interface QuizAttempt {
  id: string;
  profileUsername: string;
  documentId: string;
  documentTitle: string;
  topic: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  score: number;
  totalQuestions: number;
  createdAt: string;
}

export interface StudyChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type NavTab =
  | 'dashboard'
  | 'library'
  | 'study'
  | 'explainback'
  | 'knowledge-map'
  | 'progress'
  | 'ai-settings'
  | 'profile-settings';