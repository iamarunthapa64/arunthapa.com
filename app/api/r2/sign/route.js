import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createR2PresignedUpload, isR2Configured } from '@/lib/r2';

export async function POST(request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isR2Configured()) {
    return NextResponse.json(
      { configured: false, error: 'Cloudflare R2 is not configured in environment variables.' },
      { status: 501 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const filename = typeof body?.filename === 'string' ? body.filename : 'video.mp4';
    const contentType =
      typeof body?.contentType === 'string' && body.contentType.startsWith('video/')
        ? body.contentType
        : 'video/mp4';

    const signed = await createR2PresignedUpload({ filename, contentType });
    return NextResponse.json({ configured: true, ...signed });
  } catch (err) {
    console.error('POST /api/r2/sign error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to generate R2 upload URL.' },
      { status: 500 }
    );
  }
}
