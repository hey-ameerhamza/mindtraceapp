import { z } from 'zod';

export const ExplainBackEvaluationSchema = z.object({
  overallAssessment: z.string().min(1),
  accuracyScore: z.number().min(0).max(100),
  coveredConcepts: z.array(z.string()),
  missingConcepts: z.array(z.string()),
  misconceptions: z.array(z.string()),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  followUpQuestion: z.string().min(1),
});

export const TopicExtractionSchema = z.object({
  topics: z.array(z.string().min(2)).min(1).max(12),
});

export const QuizGenerationSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string(),
        type: z.enum(['multiple_choice', 'true_false', 'short_answer']),
        question: z.string().min(5),
        options: z.array(z.string()).optional(),
        correctAnswer: z.string().min(1),
        explanation: z.string().min(5),
        pageReference: z.number().optional(),
      })
    )
    .min(1),
});

export const KnowledgeMapSchema = z.object({
  concepts: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        summary: z.string(),
        pageRefs: z.array(z.number()),
        subtopics: z.array(
          z.object({
            title: z.string(),
            detail: z.string(),
            relation: z.string(),
          })
        ),
      })
    )
    .min(1),
});

export const AIActionRequestSchema = z.object({
  action: z.enum([
    'extract_topics',
    'explainback',
    'study_chat',
    'generate_quiz',
    'knowledge_map',
  ]),
  provider: z.enum(['gemini', 'openai', 'custom']),
  apiKey: z.string().min(8, 'API key is required').max(512, 'API key is too long'),
  modelId: z.string().min(1, 'Model ID is required').max(128, 'Model ID is too long'),
  customBaseUrl: z.string().max(2048, 'Custom provider URL is too long').optional(),
  payload: z
    .record(z.string(), z.unknown())
    .refine((payload) => Object.keys(payload).length <= 20),
});