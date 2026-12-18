'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Lock, Loader2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Button, Input } from '@/components/ui/primitives';

export default function AdminLoginPage() {
  const router = useRouter();
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [needsInitialClaim, setNeedsInitialClaim] = useState(false);
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);

  const [email, setEmail] = useState('');
  const [name, setName] = useState('Platform Super Admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated) {
          router.replace('/admin');
          return;
        }
        setNeedsInitialClaim(Boolean(data.needsInitialClaim));
        setHasEnvPasscode(Boolean(data.hasEnvPasscode));
      })
      .catch(() => {})
      .finally(() => setLoadingStatus(false));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = needsInitialClaim ? '/api/auth/claim' : '/api/auth/login';
      const payload = needsInitialClaim ? { email, name, password } : { email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed');
        setSubmitting(false);
        return;
      }
      window.location.assign('/admin');
    } catch {
      setError('Network error during authentication');
      setSubmitting(false);
    }
  }

  return (
    <div data-theme="dark-blue" className="min-h-screen bg-[#090B10] text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#A1AAB8] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Public Website</span>
        </Link>

        <div className="rounded-xl bg-[#171D29] border border-white/10 p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#22D3EE]">
              {needsInitialClaim ? (
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {needsInitialClaim ? 'First-Run Super Admin Setup' : 'Enterprise Admin Console'}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white">
              {needsInitialClaim ? 'Claim Super Admin Account' : 'Sign In to Admin Dashboard'}
            </h1>
            <p className="text-xs text-[#A1AAB8] leading-relaxed">
              {needsInitialClaim
                ? 'Set your initial Super Admin credentials to unlock multi-company management, CRM, SEO engine, and live analytics.'
                : hasEnvPasscode
                ? 'Sign in with your administrator email and configured passcode or user password.'
                : 'Enter your administrator email and password.'}
            </p>
          </div>

          {loadingStatus ? (
            <div className="py-10 flex items-center justify-center text-sm text-[#A1AAB8] gap-2">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Checking workspace security status...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {needsInitialClaim && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#A1AAB8] mb-1.5">
                    Administrator Name
                  </label>
                  <Input
                    id="auth-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#A1AAB8] mb-1.5">
                  Email Address
                </label>
                <Input
                  id="auth-email"
                  type="email"
                  placeholder="admin@yourcompany.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#A1AAB8] mb-1.5">
                  {needsInitialClaim ? 'Create Password (min 8 characters)' : 'Password'}
                </label>
                <div className="relative">
                  <Input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={needsInitialClaim ? 'Choose a strong password' : 'Enter your password'}
                    minLength={needsInitialClaim ? 8 : 1}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[#7D8796] hover:text-[#A1AAB8] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2"
                >
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Authenticating...</span>
                  </>
                ) : needsInitialClaim ? (
                  'Claim Super Admin & Open Dashboard'
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
