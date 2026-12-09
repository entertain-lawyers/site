import { Suspense } from 'react';
import { Metadata } from 'next';
import VerifyOtpClient from './VerifyOtpClient';

export const metadata: Metadata = {
  title: 'Verify Code | Forgot Password - Entertain Lawyers',
  robots: { index: false, follow: false },
};

export default function VerifyOtpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-transparent relative z-10">
      <div className="max-w-md w-full space-y-8 bg-white dark:bg-zinc-900 p-8 sm:p-10 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-black/5 dark:border-white/5 relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 bg-accent/10 blur-[50px] pointer-events-none" />
        <Suspense fallback={null}>
          <VerifyOtpClient />
        </Suspense>
      </div>
    </div>
  );
}
