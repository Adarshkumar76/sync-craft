'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import {
  ApiError,
  loginUser,
  registerUser,
  sanitizeRedirectPath,
  useAuth,
} from '@/features/auth';
import { SyncCraftLogo } from '@/features/landing/components/Logo';

type AuthMode = 'login' | 'register';

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeRedirectPath(searchParams.get('next'), '/dashboard');

  const { user, isLoading, setUser } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(safeNext);
    }
  }, [isLoading, user, safeNext, router]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);

    try {
      const authenticated =
        mode === 'login'
          ? await loginUser({ email, password })
          : await registerUser({ email, username, password });

      setUser(authenticated);
      router.replace(safeNext);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach authentication server');
      }
    } finally {
      setSubmitting(false);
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
          href="/"
          className="text-xs font-mono text-[#737373] hover:text-[#FFFFFF] transition-colors"
        >
          Home
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-[#0A0A0A] border border-[#262626] rounded-sm p-6">
          <div className="flex items-center justify-between border-b border-[#262626] pb-4 mb-5">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#737373]">
                Workspace Access
              </p>
              <h1 className="text-lg font-semibold text-[#FFFFFF] mt-1">
                {mode === 'login' ? 'Sign in to Sync-Craft' : 'Create developer account'}
              </h1>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#A3A3A3]" />
          </div>

          <div className="grid grid-cols-2 border border-[#262626] bg-[#121212] rounded-sm p-0.5 mb-5 text-xs font-mono">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-sm transition-colors ${
                mode === 'login'
                  ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                  : 'text-[#888888] hover:text-[#FFFFFF]'
              }`}
            >
              SIGN IN
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 rounded-sm transition-colors ${
                mode === 'register'
                  ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                  : 'text-[#888888] hover:text-[#FFFFFF]'
              }`}
            >
              REGISTER
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-mono text-[#A3A3A3] mb-1.5"
              >
                EMAIL ADDRESS
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@example.com"
                className="w-full px-3 py-2 bg-[#000000] border border-[#262626] focus:border-[#525252] focus:outline-none text-sm text-[#EDEDED] font-mono rounded-sm"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-username"
                  className="block text-xs font-mono text-[#A3A3A3] mb-1.5"
                >
                  USERNAME
                </label>
                <input
                  id="auth-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={32}
                  pattern="[a-zA-Z0-9_-]{3,32}"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username"
                  className="w-full px-3 py-2 bg-[#000000] border border-[#262626] focus:border-[#525252] focus:outline-none text-sm text-[#EDEDED] font-mono rounded-sm"
                />
                <p className="text-[11px] font-mono text-[#525252] mt-1">
                  3-32 characters: letters, numbers, _ or -
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-mono text-[#A3A3A3] mb-1.5"
              >
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-3 pr-10 py-2 bg-[#000000] border border-[#262626] focus:border-[#525252] focus:outline-none text-sm text-[#EDEDED] font-mono rounded-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-[#737373] hover:text-[#FFFFFF] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-mono text-[#A3A3A3] mb-1.5"
                >
                  CONFIRM PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-3 pr-10 py-2 bg-[#000000] border border-[#262626] focus:border-[#525252] focus:outline-none text-sm text-[#EDEDED] font-mono rounded-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 px-3 flex items-center text-[#737373] hover:text-[#FFFFFF] transition-colors"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="px-3 py-2 bg-[#121212] border border-[#525252] text-xs font-mono text-[#EDEDED] rounded-sm"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#FFFFFF] hover:bg-[#E5E5E5] disabled:opacity-50 text-[#000000] text-xs font-semibold rounded-sm transition-colors"
            >
              <span>
                {submitting
                  ? 'AUTHENTICATING...'
                  : mode === 'login'
                    ? 'Sign In to Workspace'
                    : 'Create Account'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </main>

      <footer className="px-6 py-4 border-t border-[#181818] text-center text-[11px] font-mono text-[#525252]">
        Sync-Craft Collaborative IDE
      </footer>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#000000] text-[#737373] font-mono text-xs flex items-center justify-center">
          Loading authentication...
        </div>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
