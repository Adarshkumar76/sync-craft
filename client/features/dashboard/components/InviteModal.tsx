'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Link2, X } from 'lucide-react';
import {
  createProjectInvite,
  listProjectInvites,
  ProjectInviteSummary,
} from '@/features/projects';
import { ApiError } from '@/features/auth';

interface InviteModalProps {
  projectId: string | null;
  projectName?: string;
  onClose: () => void;
}

export function InviteModal({ projectId, projectName, onClose }: InviteModalProps) {
  const [role, setRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');
  const [maxUses, setMaxUses] = useState<string>('5');
  const [invites, setInvites] = useState<ProjectInviteSummary[]>([]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    listProjectInvites(projectId)
      .then(setInvites)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Failed to load invites');
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  if (!projectId) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const parsedUses = maxUses.trim() ? Number(maxUses) : null;
      const created = await createProjectInvite(projectId, {
        role,
        expiresInHours: 72,
        maxUses: parsedUses,
      });
      setInvites((prev) => [created, ...prev]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to generate invite');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = (token: string) => {
    const inviteUrl = `${window.location.origin}/invite/${token}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#000000]/80 flex items-center justify-center px-4">
      <div className="w-full max-w-lg bg-[#0A0A0A] border border-[#262626] rounded-sm p-5">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">
              Share Workspace
            </h2>
            {projectName && (
              <p className="text-xs font-mono text-[#737373] mt-0.5">{projectName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#737373] hover:text-[#FFFFFF] p-1"
            aria-label="Close invite modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'EDITOR' | 'VIEWER')}
            aria-label="Collaborator role"
            className="px-3 py-2 bg-[#000000] border border-[#262626] text-xs font-mono text-[#EDEDED] rounded-sm"
          >
            <option value="EDITOR">EDITOR (Read/Write)</option>
            <option value="VIEWER">VIEWER (Read-Only)</option>
          </select>

          <input
            type="number"
            min={1}
            max={1000}
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            placeholder="Max uses"
            aria-label="Max uses"
            className="px-3 py-2 bg-[#000000] border border-[#262626] text-xs font-mono text-[#EDEDED] rounded-sm"
          />

          <button
            type="submit"
            disabled={creating}
            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FFFFFF] hover:bg-[#E5E5E5] disabled:opacity-50 text-[#000000] text-xs font-semibold rounded-sm"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{creating ? 'Generating...' : 'Generate Link'}</span>
          </button>
        </form>

        {error && (
          <div className="mb-3 px-3 py-2 bg-[#121212] border border-[#525252] text-xs font-mono text-[#EDEDED] rounded-sm">
            {error}
          </div>
        )}

        <div className="border-t border-[#262626] pt-3 max-h-60 overflow-y-auto space-y-2">
          <div className="text-[11px] font-mono uppercase text-[#737373]">
            Active Invite Tokens
          </div>
          {loading ? (
            <div className="text-xs font-mono text-[#525252] py-2">Loading invites...</div>
          ) : invites.length === 0 ? (
            <div className="text-xs font-mono text-[#525252] py-2">
              No invite links generated yet.
            </div>
          ) : (
            invites.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-2 p-2.5 bg-[#000000] border border-[#262626] rounded-sm text-xs font-mono"
              >
                <div className="min-w-0">
                  <div className="text-[#EDEDED] truncate">/invite/{inv.token}</div>
                  <div className="text-[11px] text-[#737373] mt-0.5">
                    {inv.role} &bull; Used {inv.usedCount}/{inv.maxUses ?? '∞'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(inv.token)}
                  className="shrink-0 flex items-center gap-1 px-2.5 py-1 bg-[#181818] hover:bg-[#262626] border border-[#333333] text-[#FFFFFF] rounded-sm"
                >
                  {copiedToken === inv.token ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
