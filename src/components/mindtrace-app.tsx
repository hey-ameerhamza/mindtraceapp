'use client';

import React, { useEffect, useState } from 'react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';
import { WelcomeScreen } from '@/components/onboarding/welcome-screen';
import { AppShell } from '@/components/layout/app-shell';
import { DashboardView } from '@/components/views/dashboard-view';
import { LibraryView } from '@/components/views/library-view';
import { StudyView } from '@/components/views/study-view';
import { ExplainBackView } from '@/components/views/explainback-view';
import { KnowledgeMapView } from '@/components/views/knowledge-map-view';
import { ProgressView } from '@/components/views/progress-view';
import { AISettingsView } from '@/components/views/ai-settings-view';
import { ProfileSettingsView } from '@/components/views/profile-settings-view';

export default function MindTraceApp() {
  const { activeProfile, activeTab, loadProfiles } = useMindTraceStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    void loadProfiles().finally(() => setHydrated(true));
  }, [loadProfiles]);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#fafaf9] flex items-center justify-center text-xs font-mono text-[#575753]">
        INITIALIZING MINDTRACE WORKSPACE...
      </div>
    );
  }

  if (!activeProfile) {
    return (
      <div className="animate-page-enter">
        <WelcomeScreen/>
      </div>
    );
  }

  return (
    <AppShell>
      <div key={activeTab} className="animate-page-enter">
        {activeTab === 'dashboard' && <DashboardView/>}
        {activeTab === 'library' && <LibraryView/>}
        {activeTab === 'study' && <StudyView/>}
        {activeTab === 'explainback' && <ExplainBackView/>}
        {activeTab === 'knowledge-map' && <KnowledgeMapView/>}
        {activeTab === 'progress' && <ProgressView/>}
        {activeTab === 'ai-settings' && <AISettingsView/>}
        {activeTab === 'profile-settings' && <ProfileSettingsView/>}
      </div>
    </AppShell>
  );
}