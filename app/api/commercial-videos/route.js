import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { cloudinaryTransform } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import CommercialVideo from '@/models/CommercialVideo';

function serializeCommercialVideo(doc) {
  return {
    _id: String(doc._id),
    title: doc.title,
    subtitle: doc.subtitle || '',
    videoType: doc.videoType || (doc.videoUrl ? 'mp4' : 'youtube'),
    videoUrl: doc.videoUrl || '',
    videoPublicId: doc.videoPublicId || '',
    youtubeUrl: doc.youtubeUrl || '',
    ytId: doc.ytId || '',
    thumbnailUrl: doc.thumbnailUrl,
    thumbUrl: cloudinaryTransform(doc.thumbnailUrl, 'f_auto,q_auto,w_1200,c_limit'),
    thumbnailPublicId: doc.thumbnailPublicId,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}

export async function GET(request) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ videos: [], hasMore: false });
    }

    const { searchParams } = new URL(request.url);
    const skip = Math.max(0, Number.parseInt(searchParams.get('skip') || '0', 10) || 0);
    const limitParam = searchParams.get('limit');
    const limit = limitParam
      ? Math.min(50, Math.max(1, Number.parseInt(limitParam, 10) || 4))
      : null;

    await connectDB();
    let query = CommercialVideo.find({}).sort({ order: 1, createdAt: -1 }).skip(skip);
    if (limit !== null) {
      query = query.limit(limit + 1);
    }

    const docs = await query.lean();
    const hasMore = limit !== null ? docs.length > limit : false;
    const sliced = limit !== null ? docs.slice(0, limit) : docs;

    return NextResponse.json({
      videos: sliced.map(serializeCommercialVideo),
      hasMore,
    });
  } catch (err) {
    console.error('GET /api/commercial-videos error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch commercial videos.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const subtitle = typeof body?.subtitle === 'string' ? body.subtitle.trim() : '';
    const videoUrl = typeof body?.videoUrl === 'string' ? body.videoUrl.trim() : '';
    const videoPublicId =
      typeof body?.videoPublicId === 'string' ? body.videoPublicId.trim() : '';
    const thumbnailUrl = typeof body?.thumbnailUrl === 'string' ? body.thumbnailUrl.trim() : '';
    const thumbnailPublicId =
      typeof body?.thumbnailPublicId === 'string' ? body.thumbnailPublicId.trim() : '';

    if (!title || !videoUrl || !videoPublicId || !thumbnailUrl || !thumbnailPublicId) {
      return NextResponse.json(
        { error: 'Title, video file, and thumbnail photo are required.' },
        { status: 400 }
      );
    }

    await connectDB();
    const first = await CommercialVideo.findOne({}).sort({ order: 1 }).select('order').lean();
    const nextOrder = typeof first?.order === 'number' ? first.order - 1 : 0;

    const created = await CommercialVideo.create({
      title,
      subtitle,
      videoType: 'mp4',
      videoUrl,
      videoPublicId,
      thumbnailUrl,
      thumbnailPublicId,
      order: nextOrder,
    });

    revalidatePath('/commercial');
    revalidatePath('/admin');

    return NextResponse.json(
      { video: serializeCommercialVideo(created.toObject()) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/commercial-videos error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to save commercial video.' },
      { status: 500 }
    );
  }
}
