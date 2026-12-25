import { NextResponse } from 'next/server';
import { env } from '@/env';
import fs from 'fs';
import path from 'path';
import { requireRole } from '@/lib/api-auth';
import { Role } from '@prisma/client';
import crypto from 'crypto';

export async function PUT(request: Request) {
  // STRICT DEVELOPMENT-ONLY ENFORCEMENT
  if (env.NODE_ENV === 'production') {
    return new NextResponse('Not available in production. Use R2.', { status: 403 });
  }

  // AUTHENTICATION & AUTHORIZATION — resolve the role from the database so a
  // demoted editor loses access immediately.
  const user = await requireRole(Role.ADMIN, Role.EDITOR);
  if (!user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');
  if (!token) return new NextResponse('Missing upload token', { status: 400 });

  const [payloadBase64, providedSignature] = token.split('.');
  if (!payloadBase64 || !providedSignature) {
    return new NextResponse('Malformed token', { status: 400 });
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.AUTH_SECRET)
    .update(payloadBase64)
    .digest('base64url');

  if (expectedSignature !== providedSignature) {
    return new NextResponse('Invalid token signature', { status: 403 });
  }

  let intent: { key: string; mimeType: string; expiresAt: number; userId: string };
  try {
    intent = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf8'));
  } catch (err) {
    return new NextResponse('Invalid token payload', { status: 400 });
  }

  // Verify intent ownership
  if (intent.userId !== user.id) {
    return new NextResponse('Token user mismatch', { status: 403 });
  }

  // Verify expiration
  if (Date.now() > intent.expiresAt) {
    return new NextResponse('Upload token expired', { status: 403 });
  }

  // Validate MIME Type
  const contentType = request.headers.get('content-type');
  if (contentType !== intent.mimeType) {
    return new NextResponse('MIME type mismatch', { status: 400 });
  }

  // Validate File Size (10MB for images, 50MB for PDFs)
  const contentLength = Number(request.headers.get('content-length')) || 0;
  if (contentLength > 50 * 1024 * 1024) {
    return new NextResponse('Payload too large', { status: 413 });
  }

  try {
    // STRICT CONTAINMENT:
    // The key is generated server-side in admin-media.actions.ts, e.g. "editorial/posts/uuid.jpg".
    // Even so, we resolve the absolute path and ensure it remains inside public/uploads/editorial
    const baseUploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
    const targetFilePath = path.resolve(baseUploadsDir, intent.key);

    // Compare with a trailing separator: a bare prefix check also accepts a
    // sibling such as "public/uploads-evil".
    if (!targetFilePath.startsWith(baseUploadsDir + path.sep)) {
      throw new Error('Path traversal detected in generated key');
    }

    // Read raw body
    const arrayBuffer = await request.arrayBuffer();

    // Final size check just in case content-length was missing/forged
    const maxBytes = intent.mimeType === 'application/pdf' ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (arrayBuffer.byteLength > maxBytes) {
      return new NextResponse('Payload too large', { status: 413 });
    }

    const buffer = Buffer.from(arrayBuffer);

    // Create directories safely
    const targetDir = path.dirname(targetFilePath);
    fs.mkdirSync(targetDir, { recursive: true });

    // Write file
    fs.writeFileSync(targetFilePath, buffer);

    // Consume intent (Stateless token, no delete needed)

    return new NextResponse('OK', { status: 200 });
  } catch (err) {
    console.error('Local upload proxy error:', err);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
