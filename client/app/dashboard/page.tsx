'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, LogOut, Plus } from 'lucide-react';
import { ApiError, useAuth } from '@/features/auth';
import {
  deleteProject,
  extractInviteToken,
  listProjects,
  ProjectSummary,
} from '@/features/projects';
import {
  CreateProjectModal,
  InviteModal,
  ProjectListSection,
} from '@/features/dashboard';
import { SyncCraftLogo } from '@/features/landing/components/Logo';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout } = useAuth();

  const [owned, setOwned] = useState<ProjectSummary[]>([]);
  const [shared, setShared] = useState<ProjectSummary[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [inviteTarget, setInviteTarget] = useState<ProjectSummary | null>(null);
  const [inviteTokenInput, setInviteTokenInput] = useState('');

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true);
    setError(null);
    try {
      const data = await listProjects();
      setOwned(data.owned);
      setShared(data.shared);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace('/auth?next=/dashboard');
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Failed to load workspaces');
    } finally {
      setLoadingProjects(false);
    }
  }, [router]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/auth?next=/dashboard');
      return;
    }
    loadProjects();
  }, [authLoading, user, router, loadProjects]);

  const handleDelete = async (project: ProjectSummary) => {
    try {
      await deleteProject(project.id);
      setOwned((prev) => prev.filter((item) => item.id !== project.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete project');
    }
  };

  const handleJoinWithToken = (e: React.FormEvent) => {
    e.preventDefault();
    const token = extractInviteToken(inviteTokenInput);
    if (!token) return;
    router.push(`/invite/${encodeURIComponent(token)}`);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/auth');
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#000000] text-[#737373] font-mono text-xs flex items-center justify-center">
        Verifying session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#000000] text-[#EDEDED] flex flex-col">
      <header className="h-12 px-4 sm:px-6 bg-[#0A0A0A] border-b border-[#262626] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 text-[#FFFFFF]">
          <SyncCraftLogo className="w-5 h-5" />
          <span className="font-semibold text-sm tracking-tight">Sync-Craft</span>
          <span className="text-[#333333] font-mono">/</span>
          <span className="text-xs font-mono text-[#A3A3A3]">dashboard</span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="text-xs font-mono text-[#A3A3A3] border border-[#262626] bg-[#000000] px-2.5 py-1 rounded-sm">
            {user.username}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono text-[#888888] hover:text-[#FFFFFF] border border-[#262626] hover:border-[#404040] rounded-sm"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Top Action Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 bg-[#0A0A0A] border border-[#262626] rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-base font-semibold text-[#FFFFFF]">Workspaces</h1>
              <p className="text-xs font-mono text-[#737373] mt-0.5">
                Only projects you own or joined via invite are accessible.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="shrink-0 flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] text-xs font-semibold rounded-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Workspace</span>
            </button>
          </div>

          <form
            onSubmit={handleJoinWithToken}
            className="lg:col-span-5 bg-[#0A0A0A] border border-[#262626] rounded-sm p-4 flex items-center gap-2"
          >
            <KeyRound className="w-4 h-4 text-[#737373] shrink-0" />
            <input
              type="text"
              value={inviteTokenInput}
              onChange={(e) => setInviteTokenInput(e.target.value)}
              placeholder="Paste invite URL or token..."
              aria-label="Invite token or URL"
              className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#000000] border border-[#262626] focus:border-[#525252] focus:outline-none text-xs font-mono text-[#EDEDED] rounded-sm"
            />
            <button
              type="submit"
              className="shrink-0 px-3 py-1.5 bg-[#181818] hover:bg-[#262626] border border-[#333333] text-xs font-mono text-[#FFFFFF] rounded-sm"
            >
              Join
            </button>
          </form>
        </div>

        {error && (
          <div className="px-4 py-2.5 bg-[#121212] border border-[#525252] text-xs font-mono text-[#EDEDED] rounded-sm">
            {error}
          </div>
        )}

        {loadingProjects ? (
          <div className="py-12 text-center text-xs font-mono text-[#737373]">
            Loading your workspaces...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <ProjectListSection
                title="My Projects"
                subtitle="Workspaces created and owned by you"
                emptyMessage="You haven't created any workspaces yet."
                projects={owned}
                allowManage={true}
                onShare={(p) => setInviteTarget(p)}
                onDelete={handleDelete}
              />
            </div>

            <div className="lg:col-span-5">
              <ProjectListSection
                title="Shared with Me"
                subtitle="Workspaces joined via collaborator invite"
                emptyMessage="No shared workspaces yet. Paste an invite token above to join."
                projects={shared}
                allowManage={false}
              />
            </div>
          </div>
        )}
      </main>

      <CreateProjectModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(projectId) => {
          setCreateOpen(false);
          router.push(`/workspace/${projectId}`);
        }}
      />

      <InviteModal
        projectId={inviteTarget?.id ?? null}
        projectName={inviteTarget?.name}
        onClose={() => setInviteTarget(null)}
      />
    </div>
  );
}
