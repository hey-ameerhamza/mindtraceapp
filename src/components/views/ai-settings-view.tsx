'use client';

import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';
import { AIProviderType } from '@/types/mindtrace';

const DEFAULT_MODELS: Record<AIProviderType, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  custom: 'gpt-4o-mini',
};

export function AISettingsView() {
  const { aiConfig, setAIConfig, clearAPIKey, notify } = useMindTraceStore();
  const [provider, setProvider] = useState<AIProviderType>(aiConfig.provider);
  const [apiKey, setApiKey] = useState(aiConfig.apiKey);
  const [modelId, setModelId] = useState(aiConfig.modelId);
  const [customBaseUrl, setCustomBaseUrl] = useState(aiConfig.customBaseUrl || '');
  const [testing, setTesting] = useState(false);

  const handleProviderChange = (next: AIProviderType) => {
    setProvider(next);
    setModelId(DEFAULT_MODELS[next]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      notify('error', 'Please enter an API key.');
      return;
    }
    setAIConfig({
      provider,
      apiKey: apiKey.trim(),
      modelId: modelId.trim(),
      customBaseUrl: provider === 'custom' ? customBaseUrl.trim() : '',
    });
    notify('success', 'AI configuration saved in active session memory.');
  };

  const handleTestConnection = async () => {
    if (!apiKey.trim()) {
      notify('error', 'Enter an API key before testing connection.');
      return;
    }
    setTesting(true);
    try {
      const res = await fetch('/api/validate-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          apiKey: apiKey.trim(),
          modelId: modelId.trim(),
          customBaseUrl: provider === 'custom' ? customBaseUrl.trim() : undefined,
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);

      setAIConfig({
        provider,
        apiKey: apiKey.trim(),
        modelId: modelId.trim(),
        customBaseUrl: provider === 'custom' ? customBaseUrl.trim() : '',
        isVerified: true,
      });
      notify('success', 'Connection verified with provider.');
    } catch (err: unknown) {
      setAIConfig({ isVerified: false });
      notify('error', err instanceof Error ? err.message : 'Connection verification failed.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div className="border-b border-[#e2e2df] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight">AI Settings — BYOK</h1>
        <p className="text-xs text-[#575753] mt-1">
          Connect your own AI provider credentials. MindTrace never charges for model usage or
          stores keys on disk.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#e2e2df] p-6 rounded-md space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#e2e2df] pb-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <KeyRound className="w-4 h-4"/>
            Provider Configuration
          </div>
          <span className="text-xs font-mono flex items-center gap-1.5">
            {aiConfig.isVerified ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5"/>
                Verified Active
              </>
            ) : aiConfig.apiKey ? (
              'Key Loaded (Unverified)'
            ) : (
              'Not Connected'
            )}
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium">AI Provider</label>
          <select
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value as AIProviderType)}
            className="w-full px-3 py-2 text-sm bg-[#fafaf9] border border-[#e2e2df] rounded"
          >
            <option value="gemini">Google Gemini (Recommended Default)</option>
            <option value="openai">OpenAI</option>
            <option value="custom">Custom OpenAI-Compatible Endpoint (HTTPS)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium">Model ID</label>
          <input
            type="text"
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            placeholder="e.g., gemini-2.5-flash or gpt-4o-mini"
            className="w-full px-3 py-2 text-sm font-mono bg-[#fafaf9] border border-[#e2e2df] rounded"
            required
          />
          <p className="text-[11px] text-[#575753]">
            Model ID is configurable so you can switch models whenever providers release updates.
          </p>
        </div>

        {provider === 'custom' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium">Custom HTTPS Base URL</label>
            <input
              type="url"
              value={customBaseUrl}
              onChange={(e) => setCustomBaseUrl(e.target.value)}
              placeholder="[https://api.example.com/v1](https://api.example.com/v1)"
              className="w-full px-3 py-2 text-sm font-mono bg-[#fafaf9] border border-[#e2e2df] rounded"
              required
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-medium">API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste your provider API key..."
            autoComplete="off"
            className="w-full px-3 py-2 text-sm font-mono bg-[#fafaf9] border border-[#e2e2df] rounded"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void handleTestConnection()}
            disabled={testing}
            className="px-4 py-2 text-xs font-medium border border-[#1c1c1a] text-[#141413] rounded hover:bg-[#f4f4f2] inline-flex items-center gap-2 disabled:opacity-50"
          >
            {testing && <Loader2 className="w-3.5 h-3.5 animate-spin"/>}
            Test Connection
          </button>

          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-[#1c1c1a] text-white rounded hover:bg-black"
          >
            Save to Active Session
          </button>

          {aiConfig.apiKey && (
            <button
              type="button"
              onClick={() => {
                clearAPIKey();
                setApiKey('');
                notify('success', 'API key cleared from browser memory.');
              }}
              className="px-3 py-2 text-xs text-[#575753] hover:text-[#141413] inline-flex items-center gap-1 ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5"/>
              Remove Key
            </button>
          )}
        </div>
      </form>

      {/* Honest Security & Privacy Architecture Note */}
      <div className="bg-[#f4f4f2] border border-[#e2e2df] p-5 rounded-md flex gap-3 items-start">
        <ShieldCheck className="w-4 h-4 text-[#1c1c1a] shrink-0 mt-0.5"/>
        <div className="text-xs text-[#575753] space-y-2 leading-relaxed">
          <div className="font-medium text-[#141413]">
            Credential Handling &amp; Security Limitations
          </div>
          <p>
            Your API key is held exclusively in active JavaScript memory and is never written to
            localStorage, IndexedDB, cookies, or a database. Refreshing the page, closing the tab,
            or switching profiles wipes the key immediately.
          </p>
          <p>
            Because browser memory is not a hardware secret vault, always use scoped API keys with
            provider spending limits enabled.
          </p>
        </div>
      </div>
    </div>
  );
}