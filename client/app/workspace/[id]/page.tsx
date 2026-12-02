'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EditorContainer } from '@/features/editor/EditorContainer';
import { FileTree } from '@/features/editor/FileTree';
import { TabBar } from '@/features/editor/TabBar';
import { LivePreviewPanel } from '@/features/editor/LivePreviewPanel';
import { useWorkspaceTree } from '@/features/editor/useWorkspaceTree';
import { buildWorkspaceBundle } from '@/features/editor/workspaceBundler';
import { downloadWorkspaceZip } from '@/features/editor/zipExporter';
import { ApiError, useAuth } from '@/features/auth';
import {
  getProject,
  ProjectDetail,
  ProjectFileRecord,
  ProjectPreviewInfo,
  requestWsTicket,
  startProjectPreview,
  stopProjectPreview,
} from '@/features/projects';
import { InviteModal } from '@/features/dashboard';
import { ArrowLeft, Download, Globe, Layers, Play, Share2, ShieldAlert } from 'lucide-react';

const EMPTY_FILES: ProjectFileRecord[] = [];

interface WorkspacePageProps {
  params: {
    id: string;
  };
}

export default function WorkspacePage({ params }: WorkspacePageProps) {
  const router = useRouter();
  const workspaceId = params.id;
  const { user, isLoading: authLoading } = useAuth();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [wsTicket, setWsTicket] = useState<string | null>(null);
  const [activeFilePath, setActiveFilePath] = useState<string>('');
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [accessError, setAccessError] = useState<{ status: number; message: string } | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [executionOutput, setExecutionOutput] = useState<string | null>(null);
  const [previewInfo, setPreviewInfo] = useState<ProjectPreviewInfo | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);

  const {
    files: syncedFiles,
    createFile,
    renameFile,
    deleteFile,
  } = useWorkspaceTree({
    workspaceId,
    initialFiles: project?.files ?? EMPTY_FILES,
    wsTicket,
  });

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace(`/auth?next=${encodeURIComponent(`/workspace/${workspaceId}`)}`);
      return;
    }

    let cancelled = false;
    setLoadingWorkspace(true);
    setAccessError(null);

    Promise.all([getProject(workspaceId), requestWsTicket(workspaceId)])
      .then(([loadedProject, ticketRes]) => {
        if (cancelled) return;
        setProject(loadedProject);
        setWsTicket(ticketRes.ticket);
        if (loadedProject.files.length > 0) {
          const initialPath = loadedProject.files[0].path;
          setActiveFilePath((prev) =>
            loadedProject.files.some((f) => f.path === prev) ? prev : initialPath
          );
          setOpenTabs((prev) =>
            prev.length > 0
              ? prev.filter((p) => loadedProject.files.some((f) => f.path === p))
              : [initialPath]
          );
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace(`/auth?next=${encodeURIComponent(`/workspace/${workspaceId}`)}`);
          return;
        }
        setAccessError({
          status: err instanceof ApiError ? err.status : 500,
          message:
            err instanceof ApiError
              ? err.message
              : 'Unable to verify workspace membership',
        });
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingWorkspace(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, workspaceId, router]);

  /* ── Loading / auth redirect ──────────────────────────────────────────── */
  if (authLoading || (!user && !accessError) || loadingWorkspace) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#000000] text-[#737373] font-mono text-xs">
        Verifying workspace membership...
      </div>
    );
  }

  /* ── Access error ─────────────────────────────────────────────────────── */
  if (accessError || !project || !wsTicket) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#000000] text-[#EDEDED] px-4 text-center">
        <div className="w-full max-w-md bg-[#0A0A0A] border border-[#262626] rounded-sm p-6 space-y-4">
          <div className="flex items-center justify-center gap-2 text-[#FFFFFF]">
            <ShieldAlert className="w-5 h-5" />
            <h1 className="text-base font-semibold">
              {accessError?.status === 403 ? 'Access Denied' : 'Workspace Unavailable'}
            </h1>
          </div>
          <p className="text-xs font-mono text-[#888888]">
            {accessError?.message || 'You do not have permission to access this workspace.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="px-4 py-2 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] text-xs font-semibold rounded-sm"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>

        {previewOpen && previewInfo && (
          <LivePreviewPanel
            previewUrl={previewInfo.previewUrl}
            onStop={() => void handleStopPreview()}
            onClose={() => setPreviewOpen(false)}
          />
        )}
      </div>
    );
  }

  /* ── Resolved workspace state ─────────────────────────────────────────── */
  const files =
    syncedFiles.length > 0
      ? syncedFiles
      : [
          {
            id: 'starter',
            name: 'README.md',
            path: 'README.md',
            content: `# ${project.name}\n`,
            updatedAt: project.createdAt,
          },
        ];

  const currentFile = files.find((f) => f.path === activeFilePath) || files[0];
  const resolvedTabs = openTabs.filter((p) => files.some((f) => f.path === p));
  const displayedTabs =
    resolvedTabs.length > 0 ? resolvedTabs : currentFile ? [currentFile.path] : [];
  const isViewer = project.currentUserRole === 'VIEWER';

  const handleSelectFile = (path: string) => {
    setActiveFilePath(path);
    setOpenTabs((prev) => (prev.includes(path) ? prev : [...prev, path]));
  };

  const handleCloseTab = (path: string) => {
    const remaining = displayedTabs.filter((p) => p !== path);
    setOpenTabs(remaining);
    if (activeFilePath === path && remaining.length > 0) {
      setActiveFilePath(remaining[remaining.length - 1]);
    }
  };

  const handleCreateFile = async (path: string) => {
    const created = await createFile(path, '');
    handleSelectFile(created.path);
  };

  const handleRenameFile = async (oldPath: string, newPath: string) => {
    const updated = await renameFile(oldPath, newPath);
    setOpenTabs((prev) => prev.map((p) => (p === oldPath ? updated.path : p)));
    if (activeFilePath === oldPath) {
      setActiveFilePath(updated.path);
    }
  };

  const handleDeleteFile = async (path: string) => {
    await deleteFile(path);
    const remaining = displayedTabs.filter((p) => p !== path);
    setOpenTabs(remaining);
    if (activeFilePath === path) {
      const fallback = remaining[0] || files.find((f) => f.path !== path)?.path || '';
      setActiveFilePath(fallback);
    }
  };

  const handleRunCode = () => {
    const bundle = buildWorkspaceBundle({
      workspaceId,
      files,
      entrypoint: currentFile.path,
    });
    setExecutionOutput(
      `[Workspace Bundle Ready] Entrypoint: ${bundle.entrypoint} (${bundle.language}) | Files bundled: ${bundle.files
        .map((f) => f.name)
        .join(', ')}\n(Piston streaming terminal execution ready in Phase 6)`
    );
  };

  const handleExportZip = async () => {
    await downloadWorkspaceZip({
      projectName: project.name,
      workspaceId,
      files,
    });
  };

  const handleTogglePreview = async () => {
    if (previewOpen) {
      setPreviewOpen(false);
      return;
    }
    setPreviewLoading(true);
    try {
      const info = await startProjectPreview(workspaceId);
      setPreviewInfo(info);
      setPreviewOpen(true);
    } catch (err) {
      setExecutionOutput(
        `[Preview Error] ${err instanceof Error ? err.message : 'Unable to start preview'}`
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleStopPreview = async () => {
    await stopProjectPreview(workspaceId).catch(() => {});
    setPreviewInfo(null);
    setPreviewOpen(false);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#000000] text-[#EDEDED] font-sans overflow-hidden">

      {/* ── Top Workspace Header ─────────────────────────────────────────── */}
      <header className="flex items-center justify-between h-10 px-3 bg-[#0A0A0A] border-b border-[#1E1E1E] text-xs shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-[#888888] hover:text-[#FFFFFF] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="font-semibold tracking-wide text-[#EDEDED]">DASHBOARD</span>
          </Link>
          <span className="text-[#333333]">/</span>
          <div className="flex items-center gap-1.5 font-mono text-[#CCCCCC] truncate">
            <Layers className="w-3.5 h-3.5 text-[#737373] shrink-0" />
            <span className="text-[#FFFFFF] font-medium truncate">{project.name}</span>
            <span className="px-1.5 py-0.5 text-[10px] border border-[#333333] bg-[#000000] text-[#A3A3A3] rounded-sm">
              {project.currentUserRole}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleExportZip()}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-[#121212] hover:bg-[#1E1E1E] text-[#EDEDED] rounded-sm text-xs font-mono border border-[#262626] transition-colors"
          >
            <Download className="w-3 h-3" />
            <span>Export ZIP</span>
          </button>

          <button
            type="button"
            disabled={previewLoading}
            onClick={() => void handleTogglePreview()}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-mono border transition-colors ${
              previewOpen
                ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF]'
                : 'bg-[#121212] hover:bg-[#1E1E1E] text-[#EDEDED] border-[#262626]'
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>{previewLoading ? 'Starting...' : 'Preview'}</span>
          </button>

          {project.currentUserRole === 'OWNER' && (
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-[#121212] hover:bg-[#1E1E1E] text-[#EDEDED] rounded-sm text-xs font-mono border border-[#262626] transition-colors"
            >
              <Share2 className="w-3 h-3" />
              <span>Share</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleRunCode}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-[#1E1E1E] hover:bg-[#2A2A2A] text-[#FFFFFF] rounded-sm text-xs font-mono font-medium border border-[#333333] transition-colors"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>RUN CODE</span>
          </button>
        </div>
      </header>

      {/* ── Main IDE body: sidebar + editor ─────────────────────────────── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* ── Left File Explorer Sidebar ───────────────────────────────── */}
        <aside className="w-[220px] shrink-0 flex flex-col h-full overflow-hidden">
          <FileTree
            projectName={project.name}
            files={files}
            activeFilePath={currentFile.path}
            onSelectFile={handleSelectFile}
            onCreateFile={handleCreateFile}
            onRenameFile={handleRenameFile}
            onDeleteFile={handleDeleteFile}
            readOnly={isViewer}
          />
        </aside>

        {/* ── Editor column: tab bar + monaco + output panel ──────────── */}
        <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">

          <TabBar
            openTabs={displayedTabs}
            activeFilePath={currentFile.path}
            onSelectTab={handleSelectFile}
            onCloseTab={handleCloseTab}
          />

          {/* Monaco Editor */}
          <main className="flex-1 min-h-0 relative overflow-hidden">
            <EditorContainer
              workspaceId={workspaceId}
              activeFilePath={currentFile.path}
              initialContent={currentFile.content}
              wsTicket={wsTicket}
              readOnly={isViewer}
              user={{ name: user?.username || 'Collaborator', color: '#FFFFFF' }}
              onRunCode={handleRunCode}
            />
          </main>

          {/* Execution Output Panel */}
          {executionOutput && (
            <div className="h-28 bg-[#0A0A0A] border-t border-[#1E1E1E] p-2.5 font-mono text-xs flex flex-col justify-between shrink-0">
              <div className="flex items-center justify-between text-[11px] text-[#737373] border-b border-[#1E1E1E] pb-1">
                <span>EXECUTION OUTPUT</span>
                <button
                  type="button"
                  onClick={() => setExecutionOutput(null)}
                  className="hover:text-[#FFFFFF] transition-colors"
                >
                  &times; Close
                </button>
              </div>
              <pre className="text-[#A3A3A3] overflow-y-auto whitespace-pre-wrap flex-1 py-1">
                {executionOutput}
              </pre>
            </div>
          )}
        </div>

        {previewOpen && previewInfo && (
          <LivePreviewPanel
            previewUrl={previewInfo.previewUrl}
            onStop={() => void handleStopPreview()}
            onClose={() => setPreviewOpen(false)}
          />
        )}
      </div>

      {inviteOpen && (
        <InviteModal
          projectId={project.id}
          projectName={project.name}
          onClose={() => setInviteOpen(false)}
        />
      )}
    </div>
  );
}
