'use client';

import React, { useState } from 'react';
import { ArrowRight, ShieldAlert, UserPlus, Users } from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';
import { MindTraceMark } from '@/components/ui/brand-icons';

export function WelcomeScreen() {
  const { profiles, createProfile, selectProfile, notify } = useMindTraceStore();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createProfile(username, displayName);
      notify('success', `Local profile @${username.trim().toLowerCase()} created.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] text-[#141413] flex flex-col justify-between px-4 py-10">
      <header className="max-w-3xl mx-auto w-full flex items-center justify-between border-b border-[#e2e2df] pb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#1c1c1a] text-white flex items-center justify-center rounded-lg">
            <MindTraceMark className="w-5 h-5" />
          </div>
          <span className="font-semibold tracking-tight text-base">MindTrace</span>
        </div>
        <span className="text-xs text-[#575753] font-mono">Your local academic workspace!</span>
      </header>

      <main className="max-w-3xl mx-auto w-full my-10 space-y-10">
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#141413]">
            Don&apos;t just learn it. Prove you understand it.
          </h1>
          <p className="text-[#575753] text-base max-w-2xl leading-relaxed">
            Upload your lecture notes or textbooks, study core concepts with source-grounded AI,
            and test your comprehension by explaining topics in your own words.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Create Local Profile */}
          <form
            onSubmit={handleCreate}
            className="bg-white border border-[#e2e2df] rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-[#e2e2df] pb-3">
              <UserPlus className="w-4 h-4 text-[#1c1c1a]" strokeWidth={2.3} />
              <h2 className="font-medium text-sm">Create Local Study Profile</h2>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="username" className="block text-xs font-medium text-[#141413]">
                Unique Local Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., ada_lovelace"
                className="w-full px-3 py-2 text-sm bg-[#fafaf9] border border-[#e2e2df] rounded-lg focus:outline-none focus:border-[#1c1c1a] transition-colors"
                required
              />
              <p className="text-[11px] text-[#575753]">
                3–20 characters: lowercase letters, numbers, and underscores.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="displayName" className="block text-xs font-medium text-[#141413]">
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Ada Lovelace"
                className="w-full px-3 py-2 text-sm bg-[#fafaf9] border border-[#e2e2df] rounded-lg focus:outline-none focus:border-[#1c1c1a] transition-colors"
                required
              />
            </div>

            {error && (
              <div className="p-2.5 text-xs bg-neutral-100 border border-neutral-400 text-[#141413] rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="group w-full py-2.5 px-4 bg-[#1c1c1a] text-white text-sm font-medium rounded-lg hover:bg-black transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{submitting ? 'Creating Workspace...' : 'Enter MindTrace'}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={2.3}
              />
            </button>
          </form>

          {/* Existing Local Profiles */}
          <div className="space-y-4">
            <div className="bg-white border border-[#e2e2df] rounded-lg p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#e2e2df] pb-3">
                <Users className="w-4 h-4 text-[#1c1c1a]" strokeWidth={2.3} />
                <h2 className="font-medium text-sm">Existing Browser Profiles</h2>
              </div>

              {profiles.length === 0 ? (
                <p className="text-xs text-[#575753] py-4">
                  No local profiles found in this browser yet. Create one on the left to start.
                </p>
              ) : (
                <div className="space-y-2">
                  {profiles.map((p) => (
                    <button
                      key={p.username}
                      onClick={() => selectProfile(p.username)}
                      className="group w-full text-left p-3 border border-[#e2e2df] hover:border-[#1c1c1a] rounded-lg flex items-center justify-between transition-all duration-150 bg-[#fafaf9]"
                    >
                      <div>
                        <div className="text-sm font-medium text-[#141413]">{p.displayName}</div>
                        <div className="text-xs font-mono text-[#575753]">@{p.username}</div>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 text-[#575753] group-hover:text-[#141413] group-hover:translate-x-0.5 transition-all"
                        strokeWidth={2.3}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-[#f4f4f2] border border-[#e2e2df] rounded-lg flex gap-3 items-start">
              <ShieldAlert className="w-4 h-4 text-[#575753] shrink-0 mt-0.5" strokeWidth={2.3} />
              <div className="text-xs text-[#575753] space-y-1 leading-relaxed">
                <p className="font-medium text-[#141413]">Local-First Privacy Notice</p>
                <p>
                  Profiles are stored locally in this browser&apos;s IndexedDB and are not globally
                  unique or password-protected. Usernames separate study data on this device only.
                  Bring Your Own Key (BYOK) API credentials remain strictly in active session memory.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-3xl mx-auto w-full border-t border-[#e2e2df] pt-4 text-xs text-[#575753] flex flex-wrap justify-between gap-2">
        <span>MindTrace MVP — Built for deep conceptual mastery</span>
        <span>No server database • Bring Your Own API Key</span>
      </footer>
    </div>
  );
}