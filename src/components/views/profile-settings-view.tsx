'use client';

import React, { useState } from 'react';
import { Download, Trash2, Users } from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';

export function ProfileSettingsView() {
  const {
    activeProfile,
    profiles,
    documents,
    explainBacks,
    quizzes,
    updateDisplayName,
    updateTheme,
    selectProfile,
    clearActiveStudyHistory,
    deleteActiveProfile,
    notify,
  } = useMindTraceStore();

  const [displayName, setDisplayName] = useState(activeProfile?.displayName || '');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmDeleteProfile, setConfirmDeleteProfile] = useState(false);

  if (!activeProfile) return null;

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateDisplayName(displayName);
    notify('success', 'Display name updated.');
  };

  const handleExportJSON = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      profile: activeProfile,
      documents: documents.map(({ pages, ...meta }) => ({
        ...meta,
        pageCount: pages.length,
      })),
      explainBackHistory: explainBacks,
      quizHistory: quizzes,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindtrace-${activeProfile.username}-export.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Study data exported as JSON.');
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div className="border-b border-[#e2e2df] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Profile Settings</h1>
        <p className="text-xs text-[#575753] mt-1">
          Manage your local browser profile, data exports, and storage cleanup.
        </p>
      </div>

      {/* Identity */}
      <form
        onSubmit={handleSaveName}
        className="bg-white border border-[#e2e2df] p-6 rounded-md space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-medium">Local Username</label>
            <input
              type="text"
              value={`@${activeProfile.username}`}
              disabled
              className="w-full px-3 py-2 text-sm font-mono bg-[#f4f4f2] border border-[#e2e2df] rounded text-[#575753]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#fafaf9] border border-[#e2e2df] rounded"
              required
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium">Surface Tone</label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void updateTheme('warm')}
              className={`px-3 py-1.5 text-xs border rounded ${
                activeProfile.theme === 'warm'
                  ? 'bg-[#1c1c1a] text-white border-[#1c1c1a]'
                  : 'bg-white border-[#e2e2df]'
              }`}
            >
              Warm Academic Off-White
            </button>
            <button
              type="button"
              onClick={() => void updateTheme('light')}
              className={`px-3 py-1.5 text-xs border rounded ${
                activeProfile.theme === 'light'
                  ? 'bg-[#1c1c1a] text-white border-[#1c1c1a]'
                  : 'bg-white border-[#e2e2df]'
              }`}
            >
              Crisp Pure White
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded hover:bg-black"
        >
          Save Profile Changes
        </button>
      </form>

      {/* Switch Profiles */}
      {profiles.length > 1 && (
        <div className="bg-white border border-[#e2e2df] p-6 rounded-md space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Users className="w-4 h-4"/>
            Switch Local Profile
          </div>
          <div className="flex flex-wrap gap-2">
            {profiles
              .filter((p) => p.username !== activeProfile.username)
              .map((p) => (
                <button
                  key={p.username}
                  onClick={() => void selectProfile(p.username)}
                  className="px-3 py-1.5 text-xs border border-[#e2e2df] hover:border-[#1c1c1a] rounded"
                >
                  {p.displayName} (@{p.username})
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Local Data & Export */}
      <div className="bg-white border border-[#e2e2df] p-6 rounded-md space-y-4">
        <div className="text-sm font-medium">Local Storage &amp; Data Portability</div>
        <div className="text-xs text-[#575753] space-y-1">
          <p>Stored Documents: {documents.length}</p>
          <p>ExplainBack Evaluations: {explainBacks.length}</p>
          <p>Quiz Records: {quizzes.length}</p>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={handleExportJSON}
            className="px-3.5 py-2 text-xs font-medium border border-[#1c1c1a] rounded inline-flex items-center gap-2 hover:bg-[#f4f4f2]"
          >
            <Download className="w-3.5 h-3.5"/>
            Export Study Data (JSON)
          </button>

          {!confirmClearHistory ? (
            <button
              type="button"
              onClick={() => setConfirmClearHistory(true)}
              className="px-3.5 py-2 text-xs border border-[#e2e2df] hover:border-[#1c1c1a] rounded"
            >
              Clear Study History
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await clearActiveStudyHistory();
                  setConfirmClearHistory(false);
                  notify('success', 'ExplainBack and quiz history cleared.');
                }}
                className="px-3 py-2 text-xs bg-neutral-900 text-white rounded"
              >
                Confirm Clear History
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearHistory(false)}
                className="px-2.5 py-2 text-xs border border-[#e2e2df] rounded"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-[#f4f4f2] border border-[#e2e2df] p-6 rounded-md space-y-3">
        <div className="text-sm font-medium">Delete Local Profile</div>
        <p className="text-xs text-[#575753]">
          Permanently deletes @{activeProfile.username}, all uploaded PDFs, extracted pages, concept
          maps, and history from this browser.
        </p>
        {!confirmDeleteProfile ? (
          <button
            type="button"
            onClick={() => setConfirmDeleteProfile(true)}
            className="px-3.5 py-2 text-xs border border-neutral-800 text-[#141413] rounded inline-flex items-center gap-1.5 hover:bg-neutral-200"
          >
            <Trash2 className="w-3.5 h-3.5"/>
            Delete Profile &amp; Local Data
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void deleteActiveProfile()}
              className="px-3.5 py-2 text-xs bg-black text-white rounded"
            >
              Permanently Delete Everything
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteProfile(false)}
              className="px-3 py-2 text-xs border border-[#e2e2df] bg-white rounded"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}