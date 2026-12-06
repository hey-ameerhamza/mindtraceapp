import { NextRequest, NextResponse } from 'next/server';
import {
  AIActionRequestSchema,
  ExplainBackEvaluationSchema,
  KnowledgeMapSchema,
  QuizGenerationSchema,
  TopicExtractionSchema,
} from '@/lib/ai/schemas';
import { PROMPTS } from '@/lib/ai/prompts';
import { generateProviderText, generateStructuredJSON } from '@/lib/ai/providers';

export async function POST(req: NextRequest) {
  try {
    const contentLength = Number(req.headers.get('content-length') || 0);
    if (contentLength > 100_000) {
      return NextResponse.json(
        { ok: false, error: 'AI request payload is too large.' },
        { status: 413 }
      );
    }
    const rawBody = await req.json();
    const parsed = AIActionRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid AI request payload.' },
        { status: 400 }
      );
    }

    const { action, provider, apiKey, modelId, customBaseUrl, payload } = parsed.data;

    if (action === 'extract_topics') {
      const context = String(payload.context || '').slice(0, 16000);
      if (!context) throw new Error('Document context is empty.');
      const prompt = PROMPTS.extractTopics(context);
      const data = await generateStructuredJSON(
        {
          provider,
          apiKey,
          modelId,
          customBaseUrl,
          systemPrompt: prompt.system,
          userPrompt: prompt.user,
        },
        (raw) => TopicExtractionSchema.parse(raw)
      );
      return NextResponse.json({ ok: true, data });
    }

    if (action === 'explainback') {
      const topic = String(payload.topic || '').slice(0, 300);
      const context = String(payload.context || '').slice(0, 16000);
      const studentExplanation = String(payload.studentExplanation || '').slice(0, 6000);
      if (!topic || !studentExplanation) {
        throw new Error('Topic and student explanation are required.');
      }
      const prompt = PROMPTS.explainBack(topic, context, studentExplanation);
      const data = await generateStructuredJSON(
        {
          provider,
          apiKey,
          modelId,
          customBaseUrl,
          systemPrompt: prompt.system,
          userPrompt: prompt.user,
        },
        (raw) => ExplainBackEvaluationSchema.parse(raw)
      );
      return NextResponse.json({ ok: true, data });
    }

    if (action === 'study_chat') {
      const context = String(payload.context || '').slice(0, 16000);
      const question = String(payload.question || '').slice(0, 2000);
      const history = Array.isArray(payload.history)
        ? (payload.history as { role: string; content: string }[])
            .slice(-6)
            .map((message) => ({
              role: String(message.role).slice(0, 20),
              content: String(message.content).slice(0, 2000),
            }))
        : [];
      if (!question) throw new Error('Question is required.');

      const prompt = PROMPTS.studyAssistant(context, history, question);
      const reply = await generateProviderText({
        provider,
        apiKey,
        modelId,
        customBaseUrl,
        systemPrompt: prompt.system,
        userPrompt: prompt.user,
      });
      return NextResponse.json({ ok: true, data: { reply } });
    }

    if (action === 'generate_quiz') {
      const topic = String(payload.topic || '').slice(0, 300);
      const difficulty = String(payload.difficulty || 'intermediate');
      const count = Math.min(Math.max(Number(payload.count) || 5, 1), 10);
      const context = String(payload.context || '').slice(0, 16000);

      const prompt = PROMPTS.generateQuiz(topic, difficulty, count, context);
      const data = await generateStructuredJSON(
        {
          provider,
          apiKey,
          modelId,
          customBaseUrl,
          systemPrompt: prompt.system,
          userPrompt: prompt.user,
        },
        (raw) => QuizGenerationSchema.parse(raw)
      );
      return NextResponse.json({ ok: true, data });
    }

    if (action === 'knowledge_map') {
      const context = String(payload.context || '').slice(0, 16000);
      const prompt = PROMPTS.knowledgeMap(context);
      const data = await generateStructuredJSON(
        {
          provider,
          apiKey,
          modelId,
          customBaseUrl,
          systemPrompt: prompt.system,
          userPrompt: prompt.user,
        },
        (raw) => KnowledgeMapSchema.parse(raw)
      );
      return NextResponse.json({ ok: true, data });
    }

    return NextResponse.json({ ok: false, error: 'Unsupported AI action.' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI processing failed.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}