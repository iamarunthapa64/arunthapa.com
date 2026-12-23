import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { signUploadParams } from '@/lib/cloudinary';

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const signed = signUploadParams('arun-site/photos');
    return NextResponse.json(signed);
  } catch (err) {
    console.error('POST /api/cloudinary/sign error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to generate upload signature.' },
      { status: 500 }
    );
  }
}
