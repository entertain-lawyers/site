import { afterEach, describe, expect, it, vi } from 'vitest';

describe('consultation emails', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('escapes the visitor name and advocate name in the acknowledgement email', async () => {
    // No SMTP in tests: sendEmail prints the message, tags stripped.
    const logs: string[] = [];
    vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
      logs.push(String(line));
    });
    const { sendConsultationClientAckEmail, escapeHtml } = await import('@/lib/mail');

    expect(escapeHtml('<b>"Ram" & \'Sita\'</b>')).toBe(
      '&lt;b&gt;&quot;Ram&quot; &amp; &#039;Sita&#039;&lt;/b&gt;'
    );

    await sendConsultationClientAckEmail({
      recipient: 'victim@example.com',
      fullName: '<a href="https://evil.example">Verify your account</a>',
      requestId: 'req-1',
      lawyerName: '<img src=x onerror=alert(1)>',
    });

    const body = logs.join('\n');
    // Escaped text survives tag stripping; raw markup would have been removed.
    expect(body).toContain('&lt;a href=&quot;https://evil.example&quot;&gt;Verify your account&lt;/a&gt;');
    expect(body).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});

describe('password reset email', () => {
  it('builds branded HTML and a plain-text alternative carrying the OTP', async () => {
    const { buildPasswordResetEmail } = await import('@/lib/mail');
    const { html, text } = buildPasswordResetEmail('042915');

    // OTP appears exactly once in the HTML (the code block) — never in the
    // hidden preheader, which inbox previews can expose
    expect(html.match(/042915/g)?.length).toBe(1);
    expect(html).toContain('password reset code expires in 5 minutes');
    expect(text).toContain('042915');
    expect(html).not.toContain('linear-gradient');

    // Official production wordmark, HTTPS, meaningful alt text
    expect(html).toContain('https://www.entertainlawyers.com/wordmark_white.png');
    expect(html).toContain('alt="Entertain Lawyers"');

    // Required content
    expect(html).toContain('Reset your password');
    expect(html).toContain('5 minutes');
    expect(html).toContain("Didn't request this?");
    expect(text).toContain('Verification Code: 042915');
    expect(text).toContain('expires in 5 minutes');

    // Table-based, inline-styled, no web fonts or scripts
    expect(html).toContain('role="presentation"');
    expect(html).not.toMatch(/<script|@import|fonts\.googleapis/);
  });

  it('renders six digits with spacing and survives a very long recipient', async () => {
    const logs: string[] = [];
    vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
      logs.push(String(line));
    });
    const { sendPasswordResetOTP } = await import('@/lib/mail');

    const longEmail = `${'x'.repeat(60)}+tag@mailing-list.subdomain.example-lawyers-offices.com`;
    await sendPasswordResetOTP(longEmail, '770123');

    const body = logs.join('\n');
    expect(body).toContain(`TO: ${longEmail}`);
    expect(body).toContain('770123');
  });
});

describe('email verification email', () => {
  it('builds branded HTML and a plain-text alternative carrying the OTP', async () => {
    const { buildVerifyEmailEmail } = await import('@/lib/mail');
    const { html, text } = buildVerifyEmailEmail('550211');

    // OTP appears exactly once in the HTML — never in the hidden preheader
    expect(html.match(/550211/g)?.length).toBe(1);
    expect(html).toContain('verification code expires in 5 minutes');
    expect(text).toContain('550211');
    expect(html).not.toContain('linear-gradient');

    // Official production wordmark
    expect(html).toContain('https://www.entertainlawyers.com/wordmark_white.png');
    expect(html).toContain('alt="Entertain Lawyers"');

    // Purpose-specific content, distinct from the password-reset email
    expect(html).toContain('Verify your email address');
    expect(html).toContain('Email Verification Code');
    expect(html).toContain('5 minutes');
    expect(html).toContain("Didn't create an account?");
    expect(text).toContain('Email Verification Code: 550211');
    expect(text).toContain('expires in 5 minutes');

    // Table-based, inline-styled, no web fonts or scripts
    expect(html).toContain('role="presentation"');
    expect(html).not.toMatch(/<script|@import|fonts\.googleapis/);
  });

  it('is clearly distinguishable from the password-reset email', async () => {
    const { buildPasswordResetEmail, buildVerifyEmailEmail } = await import('@/lib/mail');
    const reset = buildPasswordResetEmail('042915');
    const verify = buildVerifyEmailEmail('042915');

    expect(verify.html).not.toContain('Reset your password');
    expect(reset.html).not.toContain('Verify your email address');
    expect(verify.html).toContain('verification code expires in 5 minutes');
    expect(reset.html).toContain('password reset code expires in 5 minutes');
  });
});

describe('mail transport fallbacks', () => {
  const mutableEnv = process.env as Record<string, string | undefined>;
  const savedEnv = { ...process.env };

  afterEach(() => {
    for (const key of ['NODE_ENV', 'ENABLE_LOCAL_EMAIL_LOG', 'RESEND_API_KEY', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']) {
      if (savedEnv[key] === undefined) {
        delete mutableEnv[key];
      } else {
        mutableEnv[key] = savedEnv[key];
      }
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sends via Resend HTTPS API when RESEND_API_KEY is configured and SMTP is absent', async () => {
    mutableEnv.NODE_ENV = 'production';
    mutableEnv.RESEND_API_KEY = 're_test_1234567890';
    mutableEnv.SMTP_FROM = 'support@entertainlawyers.com';

    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'email_123' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { sendPasswordResetOTP } = await import('@/lib/mail');
    await sendPasswordResetOTP('lawyer@example.com', '123456');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toMatchObject({
      from: '"Entertain Lawyers" <support@entertainlawyers.com>',
      to: ['lawyer@example.com'],
      subject: 'Reset your password — Entertain Lawyers',
    });
  });

  it('throws clear UserFacingError on critical emails in production when no transport is configured', async () => {
    mutableEnv.NODE_ENV = 'production';
    delete mutableEnv.RESEND_API_KEY;
    delete mutableEnv.ENABLE_LOCAL_EMAIL_LOG;
    delete mutableEnv.SMTP_PASS;
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { sendPasswordResetOTP } = await import('@/lib/mail');
    await expect(sendPasswordResetOTP('lawyer@example.com', '123456')).rejects.toThrow(
      'Email delivery is not configured. Please contact the administrator.'
    );
  });
});
