'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';

export function ProgressView() {
  const { documents, explainBacks, quizzes, setActiveTab, setSelectedTopic } = useMindTraceStore();

  const totalQuizQuestions = quizzes.reduce((acc, q) => acc + q.totalQuestions, 0);
  const totalQuizCorrect = quizzes.reduce((acc, q) => acc + q.score, 0);
  const quizAccuracy =
    totalQuizQuestions > 0 ? Math.round((totalQuizCorrect / totalQuizQuestions) * 100) : 0;

  const studiedDocIds = new Set([
    ...explainBacks.map((e) => e.documentId),
    ...quizzes.map((q) => q.documentId),
  ]);

  const revisionTopics = explainBacks.filter((e) => e.evaluation.accuracyScore < 75);

  const chartData = explainBacks.slice(-8).map((e) => ({
    topic: e.topic.length > 16 ? `${e.topic.slice(0, 16)}...` : e.topic,
    score: e.evaluation.accuracyScore,
  }));

  return (
    <div className="space-y-8">
      <div className="border-b border-[#e2e2df] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Learning Progress</h1>
        <p className="text-xs text-[#575753] mt-1">
          Computed strictly from your recorded ExplainBack sessions and adaptive quizzes.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e2e2df] p-4 rounded-md">
          <div className="text-xs text-[#575753]">Documents Studied</div>
          <div className="text-2xl font-semibold mt-1">
            {studiedDocIds.size} / {documents.length}
          </div>
        </div>
        <div className="bg-white border border-[#e2e2df] p-4 rounded-md">
          <div className="text-xs text-[#575753]">ExplainBacks Completed</div>
          <div className="text-2xl font-semibold mt-1">{explainBacks.length}</div>
        </div>
        <div className="bg-white border border-[#e2e2df] p-4 rounded-md">
          <div className="text-xs text-[#575753]">Quizzes Attempted</div>
          <div className="text-2xl font-semibold mt-1">{quizzes.length}</div>
        </div>
        <div className="bg-white border border-[#e2e2df] p-4 rounded-md">
          <div className="text-xs text-[#575753]">Overall Quiz Accuracy</div>
          <div className="text-2xl font-semibold mt-1">
            {totalQuizQuestions > 0 ? `${quizAccuracy}%` : '—'}
          </div>
        </div>
      </div>

      {/* Chart */}
      <section className="bg-white border border-[#e2e2df] p-5 rounded-md space-y-4">
        <h2 className="text-sm font-medium">Recent ExplainBack Alignment Scores</h2>
        {chartData.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#575753]">
            Complete an ExplainBack session to visualize conceptual alignment scores.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart data={chartData}>
                <CartesianGrid stroke="#e2e2df" strokeDasharray="3 3" />
                <XAxis dataKey="topic" tick={{ fill: '#575753', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#575753', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#1c1c1a" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Revision Suggestions */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium">Topics Requiring Revision (Below 75% Alignment)</h2>
        {revisionTopics.length === 0 ? (
          <div className="bg-white border border-[#e2e2df] p-5 rounded-md text-xs text-[#575753]">
            No low-scoring ExplainBack topics flagged yet.
          </div>
        ) : (
          <div className="divide-y divide-[#e2e2df] border border-[#e2e2df] bg-white rounded-md">
            {revisionTopics.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium">{item.topic}</div>
                  <div className="text-xs text-[#575753]">
                    {item.documentTitle} • Score: {item.evaluation.accuracyScore}%
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedTopic(item.topic);
                    setActiveTab('explainback');
                  }}
                  className="px-3 py-1.5 text-xs bg-[#1c1c1a] text-white rounded"
                >
                  Re-Attempt ExplainBack
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}