'use client';

import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  FileText,
  KeyRound,
  Upload,
} from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';

export function DashboardView() {
  const {
    activeProfile,
    documents,
    explainBacks,
    quizzes,
    aiConfig,
    setActiveTab,
    setSelectedDocumentId,
  } = useMindTraceStore();

  const topicsUnderstood = new Set(
    explainBacks.filter((e) => e.evaluation.accuracyScore >= 75).map((e) => e.topic)
  ).size;

  const topicsRequiringRevision = new Set(
    explainBacks.filter((e) => e.evaluation.accuracyScore < 75).map((e) => e.topic)
  ).size;

  const completedSessions = explainBacks.length + quizzes.length;
  const recentDocs = [...documents]
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e2df] pb-6">
        <div>
          <p className="text-xs font-mono text-[#575753] uppercase tracking-wider">
            Student Workspace
          </p>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">
            Welcome back, {activeProfile?.displayName}
          </h1>
        </div>
        {!aiConfig.apiKey && (
          <button
            onClick={() => setActiveTab('ai-settings')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#1c1c1a] text-white rounded hover:bg-black"
          >
            <KeyRound className="w-3.5 h-3.5"/>
            Connect AI API Key (BYOK)
          </button>
        )}
      </div>

      {/* Metrics Strip (Grounded strictly in real local profile data) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e2e2df] p-4 rounded-md">
          <div className="text-xs text-[#575753]">Total Documents</div>
          <div className="text-2xl font-semibold mt-1">{documents.length}</div>
        </div>
        <div className="bg-white border border-[#e2e2df] p-4 rounded-md">
          <div className="text-xs text-[#575753]">Completed Sessions</div>
          <div className="text-2xl font-semibold mt-1">{completedSessions}</div>
        </div>
        <div className="bg-white border border-[#e2e2df] p-4 rounded-md">
          <div className="text-xs text-[#575753]">Topics Understood</div>
          <div className="text-2xl font-semibold mt-1">{topicsUnderstood}</div>
        </div>
        <div className="bg-white border border-[#e2e2df] p-4 rounded-md">
          <div className="text-xs text-[#575753]">Requiring Revision</div>
          <div className="text-2xl font-semibold mt-1">{topicsRequiringRevision}</div>
        </div>
      </div>

      {/* Quick Actions */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[#141413]">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => setActiveTab('library')}
            className="p-4 bg-white border border-[#e2e2df] hover:border-[#1c1c1a] rounded-md text-left transition-colors space-y-2"
          >
            <Upload className="w-4 h-4 text-[#1c1c1a]"/>
            <div className="text-sm font-medium">Upload Study Material</div>
            <p className="text-xs text-[#575753]">Extract text &amp; pages from a PDF.</p>
          </button>

          <button
            onClick={() => setActiveTab('study')}
            className="p-4 bg-white border border-[#e2e2df] hover:border-[#1c1c1a] rounded-md text-left transition-colors space-y-2"
          >
            <BookOpen className="w-4 h-4 text-[#1c1c1a]"/>
            <div className="text-sm font-medium">Start Study Session</div>
            <p className="text-xs text-[#575753]">Ask grounded questions or take a quiz.</p>
          </button>

          <button
            onClick={() => setActiveTab('explainback')}
            className="p-4 bg-white border border-[#e2e2df] hover:border-[#1c1c1a] rounded-md text-left transition-colors space-y-2"
          >
            <BrainCircuit className="w-4 h-4 text-[#1c1c1a]"/>
            <div className="text-sm font-medium">Practice ExplainBack</div>
            <p className="text-xs text-[#575753]">Explain a concept in your own words.</p>
          </button>

          <button
            onClick={() => setActiveTab('progress')}
            className="p-4 bg-white border border-[#e2e2df] hover:border-[#1c1c1a] rounded-md text-left transition-colors space-y-2"
          >
            <BarChart3 className="w-4 h-4 text-[#1c1c1a]"/>
            <div className="text-sm font-medium">View Progress</div>
            <p className="text-xs text-[#575753]">Review mastery and revision gaps.</p>
          </button>
        </div>
      </section>

      {/* Continue Studying / Empty State */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[#141413]">Continue Studying</h2>
        {recentDocs.length === 0 ? (
          <div className="bg-white border border-[#e2e2df] rounded-md p-8 text-center space-y-3">
            <FileText className="w-6 h-6 mx-auto text-[#575753]"/>
            <div className="text-sm font-medium">Your library is currently empty</div>
            <p className="text-xs text-[#575753] max-w-md mx-auto">
              Upload your first text-based PDF lecture note or chapter to extract topics, generate
              quizzes, and run ExplainBack evaluations.
            </p>
            <button
              onClick={() => setActiveTab('library')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded hover:bg-black"
            >
              Upload PDF Document
              <ArrowRight className="w-3.5 h-3.5"/>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#e2e2df] border border-[#e2e2df] bg-white rounded-md">
            {recentDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium text-[#141413]">{doc.title}</div>
                  <div className="text-xs text-[#575753] mt-0.5">
                    {doc.pageCount} pages • Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedDocumentId(doc.id);
                      setActiveTab('study');
                    }}
                    className="px-3 py-1.5 text-xs border border-[#e2e2df] hover:border-[#1c1c1a] rounded"
                  >
                    Study Assistant
                  </button>
                  <button
                    onClick={() => {
                      setSelectedDocumentId(doc.id);
                      setActiveTab('explainback');
                    }}
                    className="px-3 py-1.5 text-xs bg-[#1c1c1a] text-white rounded hover:bg-black"
                  >
                    ExplainBack
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}