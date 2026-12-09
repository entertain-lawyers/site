import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LazyMotion, domAnimation } from 'motion/react';
import {
  EMAIL_DELIVERY_NOT_CONFIGURED_MESSAGE,
  NO_ACCOUNT_MESSAGE,
  OAUTH_ONLY_ACCOUNT_MESSAGE,
} from '@/lib/auth-utils';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('next-auth/react', () => ({
  signIn: vi.fn(),
}));

vi.mock('@/modules/auth/auth.actions', () => ({
  requestPasswordReset: vi.fn(),
}));

vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) =>
    // eslint-disable-next-line @next/next/no-img-element
    React.createElement('img', { alt: String(props.alt ?? ''), src: String(props.src ?? '') }),
}));

import ForgotPasswordClient, { getRecoveryAlertMode } from '../ForgotPasswordClient';

describe('ForgotPasswordClient', () => {
  it('maps backend recovery errors to actionable UI alert modes', () => {
    expect(getRecoveryAlertMode(NO_ACCOUNT_MESSAGE)).toBe('no-account');
    expect(getRecoveryAlertMode(OAUTH_ONLY_ACCOUNT_MESSAGE)).toBe('oauth-only');
    expect(getRecoveryAlertMode(EMAIL_DELIVERY_NOT_CONFIGURED_MESSAGE)).toBe('mail-unavailable');
    expect(getRecoveryAlertMode('Please wait 45 seconds before requesting a new code.')).toBe('none');
  });

  it('renders cleanly on SSR without throwing under LazyMotion strict mode', () => {
    const html = renderToStaticMarkup(
      <LazyMotion features={domAnimation} strict>
        <ForgotPasswordClient />
      </LazyMotion>
    );
    expect(html).toContain('Forgot Password');
    expect(html).toContain('Send Verification Code');
    expect(html).toContain('Back to Sign In');
  });
});
