import { AIProviderType } from '@/types/mindtrace';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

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
function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const parts = address.split('.').map(Number);
    const [a, b] = parts;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a >= 224)
    );
  }

  const normalized = address.toLowerCase();
  return (
    normalized === '::' ||
    normalized === '::1' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb') ||
    normalized.startsWith('::ffff:127.') ||
    normalized.startsWith('::ffff:10.') ||
    normalized.startsWith('::ffff:192.168.')
  );
}

async function assertPublicHostname(hostname: string): Promise<void> {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local')
  ) {
    throw new Error('Private or local network endpoints are blocked for security.');
  }

  if (isIP(host)) {
    if (isPrivateAddress(host)) {
      throw new Error('Private or local network endpoints are blocked for security.');
    }
    return;
  }

  let addresses;
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new Error('Custom provider hostname could not be resolved.');
  }
  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error('Private or local network endpoints are blocked for security.');
  }
}

export async function resolveSafeEndpoint(
  provider: AIProviderType,
  modelId: string,
  customBaseUrl?: string
): Promise<string> {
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
  if (parsed.username || parsed.password) {
    throw new Error('Custom provider URL must not contain credentials.');
  }
  await assertPublicHostname(parsed.hostname);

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
  const endpoint = await resolveSafeEndpoint(provider, modelId, customBaseUrl);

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
      redirect: 'manual',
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