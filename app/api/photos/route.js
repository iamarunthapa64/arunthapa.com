import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { serializePhoto } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import Photo from '@/models/Photo';

export async function GET(request) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ photos: [], hasMore: false });
    }

    const { searchParams } = new URL(request.url);
    const skip = Math.max(0, Number.parseInt(searchParams.get('skip') || '0', 10) || 0);
    const limit = Math.min(50, Math.max(1, Number.parseInt(searchParams.get('limit') || '20', 10) || 20));

    await connectDB();
    const docs = await Photo.find({})
      .sort({ order: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit + 1)
      .lean();

    const hasMore = docs.length > limit;
    const photos = docs.slice(0, limit).map(serializePhoto);

    return NextResponse.json({ photos, hasMore });
  } catch (err) {
    console.error('GET /api/photos error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch photos.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const { url, publicId, width, height } = body || {};

    if (
      typeof url !== 'string' ||
      !url.trim() ||
      typeof publicId !== 'string' ||
      !publicId.trim() ||
      typeof width !== 'number' ||
      typeof height !== 'number' ||
      width <= 0 ||
      height <= 0
    ) {
      return NextResponse.json(
        { error: 'Invalid photo metadata. Expected url, publicId, width, and height.' },
        { status: 400 }
      );
    }

    await connectDB();
    const first = await Photo.findOne({}).sort({ order: 1 }).select('order').lean();
    const nextOrder = typeof first?.order === 'number' ? first.order - 1 : 0;

    const created = await Photo.create({
      url: url.trim(),
      publicId: publicId.trim(),
      width: Math.round(width),
      height: Math.round(height),
      order: nextOrder,
    });

    revalidatePath('/');
    revalidatePath('/admin');

    return NextResponse.json(
      { photo: serializePhoto(created.toObject()) },
      { status: 201 }
    );
  } catch (err) {
    if (err && err.code === 11000) {
      return NextResponse.json(
        { error: 'A photo with this publicId already exists.' },
        { status: 409 }
      );
    }
    console.error('POST /api/photos error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to save photo.' },
      { status: 500 }
    );
  }
}
