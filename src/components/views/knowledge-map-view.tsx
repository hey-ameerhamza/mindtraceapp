'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Loader2, Network } from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';
import { buildBoundedContext } from '@/lib/documents/pdf-extractor';
import { localDB } from '@/lib/storage/indexed-db';
import { ConceptNode } from '@/types/mindtrace';

export function KnowledgeMapView() {
  const {
    activeProfile,
    documents,
    explainBacks,
    selectedDocumentId,
    setSelectedDocumentId,
    aiConfig,
    notify,
    setActiveTab,
    setSelectedTopic,
  } = useMindTraceStore();

  const activeDoc = documents.find((d) => d.id === selectedDocumentId) ?? documents[0] ?? null;
  const [concepts, setConcepts] = useState<ConceptNode[]>([]);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeProfile || !activeDoc) return;
    void localDB.getConceptMap(activeProfile.username, activeDoc.id).then((saved) => {
      setConcepts(saved ?? []);
      if (saved?.[0]) {
        setExpandedIds({ [saved[0].id]: true });
      }
    });
  }, [activeProfile, activeDoc]);

  const handleGenerateMap = async () => {
    if (!activeProfile || !activeDoc) return;
    if (!aiConfig.apiKey) {
      notify('error', 'Configure your API key in AI Settings first.');
      return;
    }
    setLoading(true);
    try {
      const context = buildBoundedContext(activeDoc.pages, '', 14000);
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'knowledge_map',
          provider: aiConfig.provider,
          apiKey: aiConfig.apiKey,
          modelId: aiConfig.modelId,
          customBaseUrl: aiConfig.customBaseUrl,
          payload: { context },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);

      const mapped: ConceptNode[] = json.data.concepts.map(
        (c: Omit<ConceptNode, 'status'>) => ({
          ...c,
          status: 'unstudied',
        })
      );
      await localDB.saveConceptMap(activeProfile.username, activeDoc.id, mapped);
      setConcepts(mapped);
      if (mapped[0]) setExpandedIds({ [mapped[0].id]: true });
      notify('success', 'Concept tree generated and saved locally.');
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Failed to build knowledge map.');
    } finally {
      setLoading(false);
    }
  };

  const getMasteryLabel = (title: string) => {
    const attempts = explainBacks.filter(
      (e) =>
        e.documentId === activeDoc?.id &&
        e.topic.toLowerCase().includes(title.toLowerCase())
    );
    if (attempts.length === 0) return 'Unstudied';
    const best = Math.max(...attempts.map((a) => a.evaluation.accuracyScore));
    return best >= 75 ? `Understood (${best}%)` : `Needs Revision (${best}%)`;
  };

  if (documents.length === 0) {
    return (
      <div className="bg-white border border-[#e2e2df] rounded-md p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold">Knowledge Map</h1>
        <p className="text-xs text-[#575753]">
          Upload a document first to map its concepts and relationships.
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e2df] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Knowledge Map</h1>
          <p className="text-xs text-[#575753] mt-1">
            Structured concept hierarchy showing subtopics, relationships, and mastery status.
          </p>
        </div>

        <button
          onClick={() => void handleGenerateMap()}
          disabled={loading}
          className="px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded hover:bg-black disabled:opacity-50 inline-flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <Network className="w-3.5 h-3.5"/>}
          {concepts.length > 0 ? 'Regenerate Concept Tree' : 'Build Concept Tree'}
        </button>
      </div>

      <div>
        <select
          value={activeDoc?.id || ''}
          onChange={(e) => setSelectedDocumentId(e.target.value)}
          className="w-full max-w-md px-3 py-2 text-sm bg-white border border-[#e2e2df] rounded"
        >
          {documents.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.title}
            </option>
          ))}
        </select>
      </div>

      {concepts.length === 0 ? (
        <div className="bg-white border border-[#e2e2df] rounded-md p-10 text-center text-xs text-[#575753]">
          Click &ldquo;Build Concept Tree&rdquo; to extract main topics, subtopics, and conceptual
          links from {activeDoc?.title}.
        </div>
      ) : (
        <div className="space-y-3">
          {concepts.map((node) => {
            const isOpen = !!expandedIds[node.id];
            const mastery = getMasteryLabel(node.title);
            return (
              <div key={node.id} className="bg-white border border-[#e2e2df] rounded-md">
                <div className="p-4 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedIds((prev) => ({ ...prev, [node.id]: !prev[node.id] }))
                    }
                    className="flex items-center gap-2.5 text-left flex-1"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 shrink-0"/>
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0"/>
                    )}
                    <div>
                      <div className="text-sm font-medium text-[#141413]">{node.title}</div>
                      <div className="text-xs text-[#575753] mt-0.5">
                        Pages: {node.pageRefs.join(', ') || 'N/A'} • Status:{' '}
                        <span className="font-mono text-[#141413]">{mastery}</span>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setSelectedTopic(node.title);
                      setActiveTab('explainback');
                    }}
                    className="px-3 py-1.5 text-xs border border-[#e2e2df] hover:border-[#1c1c1a] rounded shrink-0"
                  >
                    Practice ExplainBack
                  </button>
                </div>

                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-[#e2e2df] bg-[#fafaf9] space-y-3">
                    <p className="text-xs text-[#141413] leading-relaxed">{node.summary}</p>
                    <div className="space-y-2 pl-4 border-l-2 border-[#1c1c1a]">
                      {node.subtopics.map((sub, i) => (
                        <div key={i} className="text-xs space-y-0.5">
                          <div className="font-medium text-[#141413]">
                            {sub.title}{' '}
                            <span className="font-mono text-[11px] text-[#575753]">
                              [{sub.relation}]
                            </span>
                          </div>
                          <p className="text-[#575753]">{sub.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}