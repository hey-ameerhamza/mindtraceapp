'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';
import { buildBoundedContext } from '@/lib/documents/pdf-extractor';
import { localDB } from '@/lib/storage/indexed-db';
import { QuizQuestion, StudyChatMessage } from '@/types/mindtrace';

const QUICK_PROMPTS = [
  'Explain this concept simply',
  'Summarize the key points with page citations',
  'Compare the main ideas in this document',
  'Give me structured revision notes',
];

export function StudyView() {
  const {
    activeProfile,
    documents,
    selectedDocumentId,
    setSelectedDocumentId,
    aiConfig,
    refreshProfileData,
    notify,
    setActiveTab,
  } = useMindTraceStore();

  const activeDoc = documents.find((d) => d.id === selectedDocumentId) ?? documents[0] ?? null;
  const [mode, setMode] = useState<'assistant' | 'quiz'>('assistant');

  // Study Assistant State
  const [messages, setMessages] = useState<StudyChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Adaptive Quiz State
  const [quizTopic, setQuizTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'foundational' | 'intermediate' | 'advanced'>(
    'intermediate'
  );
  const [questionCount, setQuestionCount] = useState(5);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [submittedCurrent, setSubmittedCurrent] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const sendStudyQuery = async (queryText: string) => {
    if (!activeDoc || !queryText.trim()) return;
    if (!aiConfig.apiKey) {
      notify('error', 'Connect your API key in AI Settings first.');
      return;
    }

    const userMsg: StudyChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: queryText.trim(),
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const context = buildBoundedContext(activeDoc.pages, queryText, 14000);
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'study_chat',
          provider: aiConfig.provider,
          apiKey: aiConfig.apiKey,
          modelId: aiConfig.modelId,
          customBaseUrl: aiConfig.customBaseUrl,
          payload: {
            context,
            question: queryText.trim(),
            history: messages.map((m) => ({ role: m.role, content: m.content })),
          },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);

      const assistantMsg: StudyChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: json.data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages([...nextHistory, assistantMsg]);
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Study Assistant error.');
    } finally {
      setSending(false);
    }
  };

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc || !aiConfig.apiKey) {
      notify('error', 'Configure your API key in AI Settings first.');
      return;
    }
    const topicLabel = quizTopic.trim() || activeDoc.title;
    setGeneratingQuiz(true);
    setQuestions([]);
    setCurrentIdx(0);
    setUserAnswers({});
    setSubmittedCurrent(false);
    setQuizCompleted(false);

    try {
      const context = buildBoundedContext(activeDoc.pages, topicLabel, 14000);
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_quiz',
          provider: aiConfig.provider,
          apiKey: aiConfig.apiKey,
          modelId: aiConfig.modelId,
          customBaseUrl: aiConfig.customBaseUrl,
          payload: {
            topic: topicLabel,
            difficulty,
            count: questionCount,
            context,
          },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      setQuestions(json.data.questions);
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const isAnswerCorrect = (q: QuizQuestion, ans?: string) => {
    if (!ans) return false;
    return ans.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
  };

  const handleFinishQuiz = async () => {
    if (!activeProfile || !activeDoc) return;
    const score = questions.reduce(
      (acc, q) => acc + (isAnswerCorrect(q, userAnswers[q.id]) ? 1 : 0),
      0
    );
    await localDB.saveQuiz({
      id: crypto.randomUUID(),
      profileUsername: activeProfile.username,
      documentId: activeDoc.id,
      documentTitle: activeDoc.title,
      topic: quizTopic.trim() || activeDoc.title,
      difficulty,
      score,
      totalQuestions: questions.length,
      createdAt: new Date().toISOString(),
    });
    await refreshProfileData();
    setQuizCompleted(true);
    notify('success', `Quiz recorded: ${score}/${questions.length}`);
  };

  if (documents.length === 0) {
    return (
      <div className="bg-white border border-[#e2e2df] rounded-md p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold">Study Session</h1>
        <p className="text-xs text-[#575753]">
          Upload a PDF document in My Library to begin studying with source citations.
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

  const currentQuestion = questions[currentIdx];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e2df] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Study Session</h1>
          <p className="text-xs text-[#575753] mt-1">
            Source-grounded study assistant and adaptive quiz testing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMode('assistant')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded border ${
              mode === 'assistant'
                ? 'bg-[#1c1c1a] text-white border-[#1c1c1a]'
                : 'bg-white text-[#141413] border-[#e2e2df]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 inline mr-1.5"/>
            Study Assistant
          </button>
          <button
            onClick={() => setMode('quiz')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded border ${
              mode === 'quiz'
                ? 'bg-[#1c1c1a] text-white border-[#1c1c1a]'
                : 'bg-white text-[#141413] border-[#e2e2df]'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5 inline mr-1.5"/>
            Adaptive Quiz
          </button>
        </div>
      </div>

      {/* Document Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f4f4f2] p-3.5 rounded-md border border-[#e2e2df]">
        <div className="flex items-center gap-2 flex-1">
          <span className="text-xs font-medium shrink-0">Active Source:</span>
          <select
            value={activeDoc?.id || ''}
            onChange={(e) => {
              setSelectedDocumentId(e.target.value);
              setMessages([]);
              setQuestions([]);
            }}
            className="w-full max-w-md px-2.5 py-1.5 text-xs bg-white border border-[#e2e2df] rounded"
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title} ({doc.pageCount} pages)
              </option>
            ))}
          </select>
        </div>

        {mode === 'assistant' && messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="text-xs text-[#575753] hover:text-[#141413] inline-flex items-center gap-1"
          >
            <MessageSquarePlus className="w-3.5 h-3.5"/>
            New Conversation
          </button>
        )}
      </div>

      {mode === 'assistant' ? (
        <div className="space-y-4">
          {/* Prompt Shortcuts */}
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                onClick={() => void sendStudyQuery(qp)}
                disabled={sending}
                className="px-3 py-1.5 text-xs bg-white border border-[#e2e2df] hover:border-[#1c1c1a] rounded transition-colors disabled:opacity-50"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Conversation Stream */}
          <div className="bg-white border border-[#e2e2df] rounded-md p-4 min-h-[320px] max-h-[480px] overflow-y-auto space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-16 text-xs text-[#575753] space-y-1">
                <p className="font-medium text-[#141413]">Ask a question about {activeDoc?.title}</p>
                <p>
                  Responses cite page numbers from your PDF and explicitly flag outside
                  information.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-md text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#f4f4f2] border border-[#e2e2df] ml-8'
                      : 'bg-white border border-[#e2e2df] mr-4'
                  }`}
                >
                  <div className="text-[11px] font-mono text-[#575753] mb-1 uppercase">
                    {m.role === 'user' ? 'Student' : 'MindTrace Study Guide'}
                  </div>
                  <div className="whitespace-pre-wrap">{m.content}</div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-[#575753]">
                <Loader2 className="w-3.5 h-3.5 animate-spin"/>
                Reviewing source pages...
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendStudyQuery(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for a step-by-step explanation, example, or clarification..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#e2e2df] rounded focus:outline-none focus:border-[#1c1c1a]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-2.5 bg-[#1c1c1a] text-white text-sm rounded hover:bg-black disabled:opacity-50"
            >
              <Send className="w-4 h-4"/>
            </button>
          </form>
        </div>
      ) : (
        /* Adaptive Quiz Mode */
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateQuiz}
            className="bg-white border border-[#e2e2df] p-5 rounded-md grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
          >
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-medium">Focus Topic (Optional)</label>
              <input
                type="text"
                value={quizTopic}
                onChange={(e) => setQuizTopic(e.target.value)}
                placeholder={`Default: ${activeDoc?.title}`}
                className="w-full px-3 py-2 text-xs bg-[#fafaf9] border border-[#e2e2df] rounded"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'foundational' | 'intermediate' | 'advanced')
                }
                className="w-full px-3 py-2 text-xs bg-[#fafaf9] border border-[#e2e2df] rounded"
              >
                <option value="foundational">Foundational</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium">Questions ({questionCount})</label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-[#fafaf9] border border-[#e2e2df] rounded"
              >
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
                <option value={8}>8 Questions</option>
              </select>
            </div>

            <div className="sm:col-span-4">
              <button
                type="submit"
                disabled={generatingQuiz}
                className="px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded hover:bg-black disabled:opacity-50 inline-flex items-center gap-2"
              >
                {generatingQuiz && <Loader2 className="w-3.5 h-3.5 animate-spin"/>}
                {generatingQuiz ? 'Generating Questions from Source...' : 'Generate Adaptive Quiz'}
              </button>
            </div>
          </form>

          {questions.length > 0 && !quizCompleted && currentQuestion && (
            <div className="bg-white border border-[#e2e2df] p-6 rounded-md space-y-5">
              <div className="flex items-center justify-between text-xs text-[#575753] border-b border-[#e2e2df] pb-3">
                <span>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="font-mono uppercase">{currentQuestion.type.replace('_', ' ')}</span>
              </div>

              <div className="text-base font-medium text-[#141413]">
                {currentQuestion.question}
              </div>

              {currentQuestion.options && currentQuestion.options.length > 0 ? (
                <div className="space-y-2">
                  {currentQuestion.options.map((opt) => {
                    const selected = userAnswers[currentQuestion.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submittedCurrent}
                        onClick={() =>
                          setUserAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                        }
                        className={`w-full text-left p-3 text-sm border rounded transition-colors ${
                          selected
                            ? 'border-[#1c1c1a] bg-[#f4f4f2] font-medium'
                            : 'border-[#e2e2df] hover:border-neutral-400'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <input
                  type="text"
                  disabled={submittedCurrent}
                  value={userAnswers[currentQuestion.id] || ''}
                  onChange={(e) =>
                    setUserAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                  }
                  placeholder="Type your short answer..."
                  className="w-full px-3 py-2 text-sm border border-[#e2e2df] rounded"
                />
              )}

              {submittedCurrent && (
                <div className="p-4 bg-[#f4f4f2] border border-[#e2e2df] rounded space-y-1.5 text-xs">
                  <div className="font-semibold">
                    {isAnswerCorrect(currentQuestion, userAnswers[currentQuestion.id])
                      ? 'Correct'
                      : `Expected Answer: ${currentQuestion.correctAnswer}`}
                  </div>
                  <p className="text-[#575753] leading-relaxed">{currentQuestion.explanation}</p>
                  {currentQuestion.pageReference && (
                    <div className="font-mono text-[11px] text-[#141413]">
                      Source Reference: Page {currentQuestion.pageReference}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                {!submittedCurrent ? (
                  <button
                    type="button"
                    disabled={!userAnswers[currentQuestion.id]}
                    onClick={() => setSubmittedCurrent(true)}
                    className="px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded disabled:opacity-50"
                  >
                    Submit Answer
                  </button>
                ) : currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentIdx((i) => i + 1);
                      setSubmittedCurrent(false);
                    }}
                    className="px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleFinishQuiz()}
                    className="px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded"
                  >
                    Complete &amp; Save Quiz
                  </button>
                )}
              </div>
            </div>
          )}

          {quizCompleted && (
            <div className="bg-white border border-[#e2e2df] p-6 rounded-md space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4"/>
                Quiz Session Complete
              </div>
              <p className="text-xs text-[#575753]">
                Your score has been saved to your local profile progress history. Practice
                ExplainBack on any missed concepts to solidify understanding.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}