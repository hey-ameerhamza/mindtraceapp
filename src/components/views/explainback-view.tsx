'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';
import { buildBoundedContext } from '@/lib/documents/pdf-extractor';
import { localDB } from '@/lib/storage/indexed-db';
import { ExplainBackEvaluation } from '@/types/mindtrace';

export function ExplainBackView() {
  const {
    activeProfile,
    documents,
    selectedDocumentId,
    setSelectedDocumentId,
    selectedTopic,
    setSelectedTopic,
    aiConfig,
    refreshProfileData,
    notify,
    setActiveTab,
  } = useMindTraceStore();

  const activeDoc = documents.find((d) => d.id === selectedDocumentId) ?? documents[0] ?? null;

  const [customTopic, setCustomTopic] = useState(selectedTopic || '');
  const [extractingTopics, setExtractingTopics] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<ExplainBackEvaluation | null>(null);

  const activeTopic = customTopic.trim();
  const sourceExcerpt = activeDoc ? buildBoundedContext(activeDoc.pages, activeTopic, 3500) : '';

  const handleExtractTopics = async () => {
    if (!activeDoc || !aiConfig.apiKey) {
      notify('error', 'Configure your AI API key in AI Settings first.');
      return;
    }
    setExtractingTopics(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'extract_topics',
          provider: aiConfig.provider,
          apiKey: aiConfig.apiKey,
          modelId: aiConfig.modelId,
          customBaseUrl: aiConfig.customBaseUrl,
          payload: { context: buildBoundedContext(activeDoc.pages, '', 12000) },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);

      const topics: string[] = json.data.topics;
      await localDB.saveDocument({ ...activeDoc, extractedTopics: topics });
      await refreshProfileData();
      if (topics[0] && !customTopic) {
        setCustomTopic(topics[0]);
        setSelectedTopic(topics[0]);
      }
      notify('success', `Extracted ${topics.length} study topics.`);
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Topic extraction failed.');
    } finally {
      setExtractingTopics(false);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !activeDoc) return;
    if (!aiConfig.apiKey) {
      notify('error', 'Connect your API key in AI Settings before running ExplainBack.');
      return;
    }
    if (!activeTopic || explanation.trim().length < 20) {
      notify('error', 'Enter a topic and at least a few sentences explaining it in your own words.');
      return;
    }

    setEvaluating(true);
    setEvaluation(null);
    try {
      const context = buildBoundedContext(activeDoc.pages, activeTopic, 14000);
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'explainback',
          provider: aiConfig.provider,
          apiKey: aiConfig.apiKey,
          modelId: aiConfig.modelId,
          customBaseUrl: aiConfig.customBaseUrl,
          payload: {
            topic: activeTopic,
            context,
            studentExplanation: explanation,
          },
        }),
      });

      const json = await res.json();
      if (!json.ok) throw new Error(json.error);

      const evalResult: ExplainBackEvaluation = json.data;
      setEvaluation(evalResult);

      await localDB.saveExplainBack({
        id: crypto.randomUUID(),
        profileUsername: activeProfile.username,
        documentId: activeDoc.id,
        documentTitle: activeDoc.title,
        topic: activeTopic,
        studentExplanation: explanation,
        evaluation: evalResult,
        createdAt: new Date().toISOString(),
      });
      await refreshProfileData();
      notify('success', 'ExplainBack evaluation complete and saved locally.');
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setEvaluating(false);
    }
  };

  if (documents.length === 0) {
    return (
      <div className="bg-white border border-[#e2e2df] rounded-md p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold">ExplainBack Comprehension Engine</h1>
        <p className="text-xs text-[#575753] max-w-md mx-auto">
          Upload a PDF document first so MindTrace can compare your explanation against your
          actual course material.
        </p>
        <button
          onClick={() => setActiveTab('library')}
          className="px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded"
        >
          Go to My Library
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[#e2e2df] pb-5">
        <div className="text-xs font-mono text-[#575753] uppercase">Signature Workflow</div>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">ExplainBack Evaluation</h1>
        <p className="text-xs text-[#575753] mt-1">
          Articulate a concept in your own words. MindTrace audits your reasoning against the
          uploaded source material.
        </p>
      </div>

      {/* Step 1 & 2: Document & Topic Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium">1. Source Document</label>
          <select
            value={activeDoc?.id || ''}
            onChange={(e) => {
              setSelectedDocumentId(e.target.value);
              setEvaluation(null);
            }}
            className="w-full px-3 py-2 text-sm bg-white border border-[#e2e2df] rounded focus:outline-none focus:border-[#1c1c1a]"
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title} ({doc.pageCount} pages)
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium">2. Concept or Topic</label>
            <button
              type="button"
              onClick={() => void handleExtractTopics()}
              disabled={extractingTopics}
              className="text-xs underline text-[#141413] flex items-center gap-1 disabled:opacity-50"
            >
              {extractingTopics ? (
                <Loader2 className="w-3 h-3 animate-spin"/>
              ) : (
                <Sparkles className="w-3 h-3"/>
              )}
              Extract Topics with AI
            </button>
          </div>
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="Type a topic or select an extracted chip below..."
            className="w-full px-3 py-2 text-sm bg-white border border-[#e2e2df] rounded focus:outline-none focus:border-[#1c1c1a]"
          />
        </div>
      </div>

      {activeDoc && activeDoc.extractedTopics.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeDoc.extractedTopics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setCustomTopic(topic);
                setSelectedTopic(topic);
              }}
              className={`px-3 py-1 text-xs rounded border transition-colors ${
                customTopic === topic
                  ? 'bg-[#1c1c1a] text-white border-[#1c1c1a]'
                  : 'bg-white text-[#141413] border-[#e2e2df] hover:border-[#1c1c1a]'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      )}

      {/* Step 3: Collapsible Source Reference */}
      <details className="bg-[#f4f4f2] border border-[#e2e2df] rounded-md p-4">
        <summary className="text-xs font-medium cursor-pointer flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5"/>
          3. View Relevant Source Excerpt (Hide while testing recall)
        </summary>
        <pre className="mt-3 text-xs text-[#575753] whitespace-pre-wrap font-sans leading-relaxed max-h-56 overflow-y-auto border-t border-[#e2e2df] pt-3">
          {sourceExcerpt || 'No text available.'}
        </pre>
      </details>

      {/* Step 4 & 5: Student Explanation Input */}
      <form onSubmit={handleEvaluate} className="space-y-3">
        <label htmlFor="studentExplanation" className="block text-sm font-medium">
          4. Explain this concept in your own words
        </label>
        <textarea
          id="studentExplanation"
          rows={6}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Write as if you are teaching this concept to a classmate without looking at your notes. Include key mechanisms, definitions, and how ideas connect..."
          className="w-full p-3.5 text-sm bg-white border border-[#e2e2df] rounded-md focus:outline-none focus:border-[#1c1c1a] leading-relaxed"
          required
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#575753]">
            {explanation.trim().split(/\s+/).filter(Boolean).length} words
          </span>
          <button
            type="submit"
            disabled={evaluating}
            className="px-5 py-2.5 bg-[#1c1c1a] text-white text-sm font-medium rounded hover:bg-black disabled:opacity-50 inline-flex items-center gap-2"
          >
            {evaluating && <Loader2 className="w-4 h-4 animate-spin"/>}
            {evaluating ? 'Auditing Comprehension...' : 'Evaluate My Explanation'}
          </button>
        </div>
      </form>

      {/* Step 7: Structured Evaluation Report */}
      {evaluation && (
        <section className="border-t border-[#e2e2df] pt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#e2e2df] p-5 rounded-md">
            <div className="space-y-1">
              <div className="text-xs font-mono text-[#575753] uppercase">
                Formative Feedback Report
              </div>
              <p className="text-sm text-[#141413] leading-relaxed">
                {evaluation.overallAssessment}
              </p>
            </div>
            <div className="shrink-0 text-left sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-[#e2e2df]">
              <div className="text-xs text-[#575753]">Indicative Alignment</div>
              <div className="text-3xl font-semibold">{evaluation.accuracyScore}%</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Understood Correctly */}
            <div className="bg-white border border-[#e2e2df] p-5 rounded-md space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                <CheckCircle2 className="w-4 h-4 text-[#1c1c1a]"/>
                What You Understood Correctly
              </div>
              <ul className="space-y-1.5 text-xs text-[#141413] list-disc pl-4">
                {evaluation.coveredConcepts.length > 0 ? (
                  evaluation.coveredConcepts.map((item, idx) => <li key={idx}>{item}</li>)
                ) : (
                  <li className="text-[#575753]">No specific source concepts verified yet.</li>
                )}
                {evaluation.strengths.map((s, idx) => (
                  <li key={`s-${idx}`} className="text-[#575753]">
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            {/* Missing & Corrections */}
            <div className="bg-white border border-[#e2e2df] p-5 rounded-md space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                <AlertCircle className="w-4 h-4 text-[#1c1c1a]"/>
                Missing Points &amp; Misconceptions
              </div>
              <ul className="space-y-1.5 text-xs text-[#141413] list-disc pl-4">
                {evaluation.misconceptions.map((m, idx) => (
                  <li key={`m-${idx}`} className="font-medium">
                    Correction needed: {m}
                  </li>
                ))}
                {evaluation.missingConcepts.map((c, idx) => (
                  <li key={`c-${idx}`}>Missing from source: {c}</li>
                ))}
                {evaluation.misconceptions.length === 0 &&
                  evaluation.missingConcepts.length === 0 && (
                    <li className="text-[#575753]">No major omissions detected.</li>
                  )}
              </ul>
            </div>
          </div>

          {/* How to Improve + Follow-up Question */}
          <div className="bg-[#f4f4f2] border border-[#e2e2df] p-5 rounded-md space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide">
                How to Strengthen Your Explanation
              </h3>
              <ul className="mt-2 space-y-1 text-xs text-[#141413] list-disc pl-4">
                {evaluation.improvements.map((imp, idx) => (
                  <li key={idx}>{imp}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#e2e2df] pt-4 flex items-start gap-2.5">
              <HelpCircle className="w-4 h-4 text-[#1c1c1a] shrink-0 mt-0.5"/>
              <div>
                <div className="text-xs font-semibold">Follow-Up Check Question</div>
                <p className="text-sm text-[#141413] mt-0.5">{evaluation.followUpQuestion}</p>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}