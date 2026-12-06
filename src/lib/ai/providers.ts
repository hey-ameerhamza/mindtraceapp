import { AIProviderType } from '@/types/mindtrace';

export interface ProviderCallOptions {
  provider: AIProviderType;
  apiKey: string;
  modelId: string;
  customBaseUrl?: string;
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
}

const ALLOWED_PROVIDER_HOSTS: Record<'gemini' | 'openai', string> = {
  gemini: 'https://generativelanguage.googleapis.com',
  openai: 'https://api.openai.com',
};

/**
 * Validates provider endpoint to prevent SSRF attacks.
 * Never logs or exposes the API key.
 */
export function resolveSafeEndpoint(
  provider: AIProviderType,
  modelId: string,
  customBaseUrl?: string
): string {
  const cleanModel = modelId.trim();
  if (!/^[a-zA-Z0-9._:-]+$/.test(cleanModel)) {
    throw new Error('Invalid model identifier format.');
  }

  if (provider === 'gemini') {
    return `${ALLOWED_PROVIDER_HOSTS.gemini}/v1beta/models/${cleanModel}:generateContent`;
  }

  if (provider === 'openai') {
    return `${ALLOWED_PROVIDER_HOSTS.openai}/v1/chat/completions`;
  }

  if (!customBaseUrl) {
    throw new Error('Custom provider requires an HTTPS base URL.');
  }

  let parsed: URL;
  try {
    parsed = new URL(customBaseUrl);
  } catch {
    throw new Error('Invalid custom provider URL.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Custom provider base URL must use HTTPS.');
  }

  // Block private/loopback IP ranges to prevent SSRF
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    host.endsWith('.local')
  ) {
    throw new Error('Private or local network endpoints are blocked for security.');
  }

  const normalizedBase = customBaseUrl.replace(/\/+$/, '');
  return `${normalizedBase}/chat/completions`;
}

function normalizeProviderError(status: number, provider: AIProviderType): Error {
  if (status === 401 || status === 403) {
    return new Error(`Authentication failed for ${provider}. Verify your API key and permissions.`);
  }
  if (status === 404) {
    return new Error(`Model not found on ${provider}. Verify the configured Model ID.`);
  }
  if (status === 429) {
    return new Error(`Rate limit or quota exceeded on ${provider}. Wait briefly and try again.`);
  }
  if (status >= 500) {
    return new Error(`The ${provider} service is temporarily unavailable (HTTP ${status}).`);
  }
  return new Error(`Provider request failed with status ${status}.`);
}

export async function generateProviderText(options: ProviderCallOptions): Promise<string> {
  const { provider, apiKey, modelId, customBaseUrl, systemPrompt, userPrompt, jsonMode } = options;
  const endpoint = resolveSafeEndpoint(provider, modelId, customBaseUrl);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    if (provider === 'gemini') {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
          },
        }),
      });

      if (!response.ok) {
        throw normalizeProviderError(response.status, provider);
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text || typeof text !== 'string') {
        throw new Error('Gemini returned an empty response.');
      }
      return text;
    }

    // OpenAI or OpenAI-compatible provider
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: modelId,
        temperature: 0.2,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      throw normalizeProviderError(response.status, provider);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text || typeof text !== 'string') {
      throw new Error('Provider returned an empty response.');
    }
    return text;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('AI provider request timed out after 45 seconds.');
    }
    throw err instanceof Error ? err : new Error('Unexpected AI provider error.');
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateStructuredJSON<T>(
  options: ProviderCallOptions,
  parser: (raw: unknown) => T
): Promise<T> {
  const rawText = await generateProviderText({ ...options, jsonMode: true });
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new Error('The AI provider returned malformed JSON. Please retry.');
  }

  try {
    return parser(parsedJson);
  } catch {
    throw new Error('The AI response did not match the required academic evaluation schema.');
  }
}