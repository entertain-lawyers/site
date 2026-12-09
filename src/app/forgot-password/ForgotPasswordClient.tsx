'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { requestPasswordReset } from '@/modules/auth/auth.actions';
import {
  EMAIL_DELIVERY_NOT_CONFIGURED_MESSAGE,
  NO_ACCOUNT_MESSAGE,
  OAUTH_ONLY_ACCOUNT_MESSAGE,
} from '@/lib/auth-utils';
import Link from 'next/link';
import Image from 'next/image';
import { Mail, ArrowLeft, Loader2, UserPlus, HelpCircle } from 'lucide-react';
import { AnimatePresence, Appear, MotionButton } from '@/components/motion/primitives';

export type RecoveryAlertMode = 'none' | 'no-account' | 'oauth-only' | 'mail-unavailable';

export function getRecoveryAlertMode(errorMessage: string): RecoveryAlertMode {
  if (errorMessage === NO_ACCOUNT_MESSAGE) return 'no-account';
  if (errorMessage === OAUTH_ONLY_ACCOUNT_MESSAGE) return 'oauth-only';
  if (errorMessage === EMAIL_DELIVERY_NOT_CONFIGURED_MESSAGE) return 'mail-unavailable';
  return 'none';
}

export default function ForgotPasswordClient() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  // Tracks actionable recovery UI mode when the backend returns a specific error.
  const [alertMode, setAlertMode] = useState<RecoveryAlertMode>('none');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    setError('');
    setAlertMode('none');
    setLoading(true);

    try {
      const res = await requestPasswordReset({ email: trimmedEmail });
      if (!res.success) {
        const message = res.error || 'Failed to send verification code. Please try again.';
        setAlertMode(getRecoveryAlertMode(message));
        throw new Error(message);
      }

      // Store in session storage as fallback for the verify page
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('reset_email', trimmedEmail);
      }

      router.push(`/forgot-password/verify?email=${encodeURIComponent(trimmedEmail)}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const resetAlertAndFocus = () => {
    setError('');
    setAlertMode('none');
    document.getElementById('email')?.focus();
  };

  return (
    <>
      <div className="text-center relative z-10 mb-8">
        <Link href="/" className="inline-block group mb-6">
          <div className="relative w-[180px] h-14 mx-auto overflow-hidden transition-transform duration-300 group-hover:scale-[1.02]">
            <Image
              src="/logo.jpg"
              alt="Entertain Lawyers"
              fill
              className="object-contain"
              priority
            />
          </div>
          <span className="sr-only">Entertain Lawyers</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy dark:text-white tracking-tight">
          Forgot Password
        </h1>
        <p className="mt-2 text-sm text-text-secondary max-w-sm mx-auto leading-relaxed">
          Enter your registered email address and we&apos;ll send you a 6-digit verification code.
        </p>
      </div>

      <form className="space-y-6 relative z-10" onSubmit={handleSubmit}>
        <AnimatePresence initial={false}>
          {error && (
            <Appear key="error">
              <div
                role="alert"
                className="p-4 bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300 text-sm rounded-xl font-medium"
              >
                {error}
                {alertMode === 'no-account' && (
                  <div className="mt-4 space-y-2.5">
                    <Link
                      href="/login?mode=register"
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-accent hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-colors"
                    >
                      <UserPlus className="w-4 h-4" aria-hidden="true" />
                      Create an Account
                    </Link>
                    <button
                      type="button"
                      onClick={resetAlertAndFocus}
                      className="w-full text-sm font-semibold text-text-secondary hover:text-navy dark:hover:text-white transition-colors"
                    >
                      Try another email address
                    </button>
                  </div>
                )}
                {(alertMode === 'oauth-only' || alertMode === 'mail-unavailable') && (
                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setGoogleLoading(true);
                        signIn('google', { callbackUrl: '/dashboard', redirect: true });
                      }}
                      disabled={googleLoading}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-border bg-white dark:bg-zinc-900 text-sm font-bold text-navy dark:text-white hover:bg-surface-alt focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent disabled:opacity-60 transition-colors shadow-xs"
                    >
                      {googleLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                        </svg>
                      )}
                      <span>Continue with Google</span>
                    </button>
                    {alertMode === 'mail-unavailable' && (
                      <Link
                        href="/contact"
                        className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-white/70 dark:bg-zinc-900/50 text-xs font-bold text-red-700 dark:text-red-300 hover:bg-white dark:hover:bg-zinc-900 transition-colors"
                      >
                        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        Contact Support for Password Assistance
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={resetAlertAndFocus}
                      className="w-full text-xs sm:text-sm font-semibold text-text-secondary hover:text-navy dark:hover:text-white transition-colors"
                    >
                      Try another email address
                    </button>
                  </div>
                )}
              </div>
            </Appear>
          )}
        </AnimatePresence>

        <div>
          <label htmlFor="email" className="block text-sm font-semibold text-text-secondary mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-text-muted">
              <Mail className="w-5 h-5" aria-hidden="true" />
            </div>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="appearance-none block w-full pl-11 pr-4 py-3 bg-surface-alt border border-border rounded-xl text-navy dark:text-white placeholder-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:border-accent transition-colors text-base sm:text-sm font-medium"
              placeholder="name@example.com"
            />
          </div>
        </div>

        <div>
          <MotionButton
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-accent hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-[background-color,border-color,color,box-shadow,opacity] duration-300 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending Code...
              </>
            ) : (
              'Send Verification Code'
            )}
          </MotionButton>
        </div>

        <div className="text-center pt-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sign In
          </Link>
        </div>
      </form>
    </>
  );
}
