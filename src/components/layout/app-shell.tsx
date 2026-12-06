'use client';

import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  Brain,
  FolderKanban,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  Network,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';
import { NavTab } from '@/types/mindtrace';
import { MindTraceMark } from '@/components/ui/brand-icons';

interface NavItemConfig {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'library', label: 'My Library', icon: FolderKanban },
  { id: 'study', label: 'Study Session', icon: BookOpen },
  { id: 'explainback', label: 'ExplainBack', icon: Brain },
  { id: 'knowledge-map', label: 'Knowledge Map', icon: Network },
  { id: 'progress', label: 'Progress', icon: Activity },
  { id: 'ai-settings', label: 'AI Settings', icon: KeyRound },
  { id: 'profile-settings', label: 'Profile Settings', icon: SlidersHorizontal },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeProfile,
    activeTab,
    setActiveTab,
    logoutProfile,
    aiConfig,
    notification,
    clearNotification,
  } = useMindTraceStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const bgClass = activeProfile?.theme === 'light' ? 'bg-white' : 'bg-[#fafaf9]';

  const handleNav = (id: NavTab) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className={`min-h-screen flex flex-col md:flex-row ${bgClass} text-[#141413]`}>
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-[#e2e2df] bg-white sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#1c1c1a] text-white flex items-center justify-center rounded-lg">
            <MindTraceMark className="w-5 h-5" />
          </div>
          <span className="font-semibold text-sm tracking-tight">MindTrace</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle Navigation"
          className="p-2 border border-[#e2e2df] rounded-lg active:scale-95 transition-transform"
        >
          {mobileMenuOpen ? (
            <X className="w-4 h-4" strokeWidth={2.4} />
          ) : (
            <Menu className="w-4 h-4" strokeWidth={2.4} />
          )}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'fixed inset-0 z-40 flex' : 'hidden'
        } md:flex md:w-64 md:shrink-0 border-r border-[#e2e2df] bg-[#f4f4f2] flex-col justify-between transition-all duration-200`}
      >
        <div className="p-4 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 px-1">
              <div className="w-8 h-8 bg-[#1c1c1a] text-white flex items-center justify-center rounded-lg shadow-xs">
                <MindTraceMark className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm tracking-tight leading-none">MindTrace</div>
                <div className="text-[10px] font-mono text-[#575753] mt-1 tracking-wider">
                  ACADEMIC STUDIO
                </div>
              </div>
            </div>
            {mobileMenuOpen && (
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="md:hidden p-1.5 rounded-lg border border-[#e2e2df] bg-white"
              >
                <X className="w-4 h-4" strokeWidth={2.4} />
              </button>
            )}
          </div>

          <nav className="space-y-1" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`group w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-lg transition-all duration-150 ${
                    isActive
                      ? 'bg-[#1c1c1a] text-white font-medium translate-x-0.5'
                      : 'text-[#575753] hover:text-[#141413] hover:bg-[#e9e9e6]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition-transform duration-150 ${
                        isActive ? 'scale-105' : 'group-hover:scale-105'
                      }`}
                      strokeWidth={2.3}
                    />
                    {item.label}
                  </span>
                  {item.id === 'ai-settings' && (
                    <span
                      className={`w-2 h-2 rounded-full transition-colors ${
                        aiConfig.apiKey
                          ? isActive
                            ? 'bg-white'
                            : 'bg-[#1c1c1a]'
                          : 'border-[1.5px] border-neutral-400'
                      }`}
                      title={aiConfig.apiKey ? 'API Key Active in Memory' : 'No API Key Configured'}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#e2e2df] space-y-3">
          <div className="px-1">
            <div className="text-xs font-medium text-[#141413] truncate">
              {activeProfile?.displayName}
            </div>
            <div className="text-[11px] font-mono text-[#575753] truncate">
              @{activeProfile?.username}
            </div>
          </div>
          <button
            onClick={logoutProfile}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#575753] hover:text-[#141413] border border-[#e2e2df] bg-white rounded-lg transition-all duration-150 active:scale-[0.99]"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={2.3} />
            Switch Profile / Lock Session
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {notification && (
          <div
            role="status"
            className={`px-4 py-2.5 text-xs border-b border-[#e2e2df] flex items-center justify-between animate-page-enter ${
              notification.type === 'error'
                ? 'bg-neutral-900 text-white'
                : 'bg-white text-[#141413]'
            }`}
          >
            <span>{notification.message}</span>
            <button onClick={clearNotification} className="underline ml-4 font-medium">
              Dismiss
            </button>
          </div>
        )}

        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8">{children}</div>
      </main>
    </div>
  );
}