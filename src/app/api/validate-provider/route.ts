import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateProviderText } from '@/lib/ai/providers';

const ValidateSchema = z.object({
  provider: z.enum(['gemini', 'openai', 'custom']),
  apiKey: z.string().min(8).max(512),
  modelId: z.string().min(1).max(128),
  customBaseUrl: z.string().max(2048).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ValidateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid provider configuration fields.' },
        { status: 400 }
      );
    }

    const { provider, apiKey, modelId, customBaseUrl } = parsed.data;

    await generateProviderText({
      provider,
      apiKey,
      modelId,
      customBaseUrl,
      systemPrompt: 'Reply with the single word: OK',
      userPrompt: 'Connection verification check.',
    });

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    // Never echo back request body or API keys in error responses
    const message =
      err instanceof Error ? err.message : 'Unable to validate provider connection.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}