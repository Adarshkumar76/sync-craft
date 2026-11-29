'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound, ShieldAlert, UserPlus } from 'lucide-react';
import { ApiError, useAuth } from '@/features/auth';
import { claimInvite, InvitePreview, previewInvite } from '@/features/projects';
import { SyncCraftLogo } from '@/features/landing/components/Logo';

interface InvitePageProps {
  params: {
    token: string;
  };
}

export default function InviteClaimPage({ params }: InvitePageProps) {
  const router = useRouter();
  const token = decodeURIComponent(params.token);
  const { user, isLoading: authLoading } = useAuth();

  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    previewInvite(token)
      .then(setInvite)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Unable to load invite');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleClaim = async () => {
    setClaiming(true);
    setError(null);
    try {
      const result = await claimInvite(token);
      router.replace(`/workspace/${result.projectId}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(`/auth?next=${encodeURIComponent(`/invite/${token}`)}`);
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Failed to claim invite');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#EDEDED] flex flex-col justify-between">
      <header className="h-14 px-6 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 text-[#FFFFFF]">
          <SyncCraftLogo className="w-6 h-6" />
          <span className="font-semibold text-sm tracking-tight">Sync-Craft</span>
        </Link>
        <Link
          href="/dashboard"
          className="text-xs font-mono text-[#888888] hover:text-[#FFFFFF]"
        >
          Dashboard
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-[#0A0A0A] border border-[#262626] rounded-sm p-6">
          {loading ? (
            <div className="text-center py-8 text-xs font-mono text-[#737373]">
              Validating invite token...
            </div>
          ) : !invite ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#FFFFFF]">
                <ShieldAlert className="w-5 h-5" />
                <h1 className="text-base font-semibold">Invite Unavailable</h1>
              </div>
              <p className="text-xs font-mono text-[#888888]">
                {error || 'This invite link is invalid or no longer exists.'}
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] text-[#000000] text-xs font-semibold rounded-sm"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-[#262626] pb-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#737373]">
                    Workspace Invitation
                  </p>
                  <h1 className="text-lg font-semibold text-[#FFFFFF] mt-1">
                    {invite.projectName}
                  </h1>
                </div>
                <KeyRound className="w-5 h-5 text-[#A3A3A3]" />
              </div>

              <div className="space-y-2 text-xs font-mono bg-[#000000] border border-[#262626] p-3.5 rounded-sm">
                <div className="flex justify-between">
                  <span className="text-[#737373]">Invited By</span>
                  <span className="text-[#FFFFFF]">{invite.invitedBy}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#737373]">Granted Role</span>
                  <span className="text-[#FFFFFF] font-semibold">{invite.role}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#737373]">Template</span>
                  <span className="text-[#A3A3A3]">{invite.templateType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#737373]">Uses</span>
                  <span className="text-[#A3A3A3]">
                    {invite.usedCount} / {invite.maxUses ?? '∞'}
                  </span>
                </div>
              </div>

              {error && (
                <div className="px-3 py-2 bg-[#121212] border border-[#525252] text-xs font-mono text-[#EDEDED] rounded-sm">
                  {error}
                </div>
              )}

              {!invite.isValid ? (
                <div className="space-y-3">
                  <p className="text-xs font-mono text-[#A3A3A3]">
                    {invite.isExpired
                      ? 'This invite link has expired.'
                      : 'This invite link has reached its maximum number of claims.'}
                  </p>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#181818] border border-[#333333] text-xs font-mono text-[#FFFFFF] rounded-sm"
                  >
                    <span>Return to Dashboard</span>
                  </Link>
                </div>
              ) : authLoading ? (
                <div className="text-xs font-mono text-[#737373]">Checking session...</div>
              ) : !user ? (
                <div className="space-y-3">
                  <p className="text-xs font-mono text-[#888888]">
                    Sign in or register an account to bind this workspace membership to your profile.
                  </p>
                  <Link
                    href={`/auth?next=${encodeURIComponent(`/invite/${token}`)}`}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] text-xs font-semibold rounded-sm"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Sign In to Accept Invite</span>
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleClaim}
                  disabled={claiming}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#FFFFFF] hover:bg-[#E5E5E5] disabled:opacity-50 text-[#000000] text-xs font-semibold rounded-sm"
                >
                  <span>{claiming ? 'JOINING WORKSPACE...' : `Join as ${user.username}`}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="px-6 py-4 border-t border-[#181818] text-center text-[11px] font-mono text-[#525252]">
        Verified Invite Claim &bull; Sync-Craft
      </footer>
    </div>
  );
}
