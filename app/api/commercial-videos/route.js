import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { cloudinaryTransform } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import { extractYouTubeId } from '@/lib/youtube';
import CommercialVideo from '@/models/CommercialVideo';

function serializeCommercialVideo(doc) {
  return {
    _id: String(doc._id),
    title: doc.title,
    subtitle: doc.subtitle || '',
    youtubeUrl: doc.youtubeUrl,
    ytId: doc.ytId,
    thumbnailUrl: doc.thumbnailUrl,
    thumbUrl: cloudinaryTransform(doc.thumbnailUrl, 'f_auto,q_auto,w_1200,c_limit'),
    thumbnailPublicId: doc.thumbnailPublicId,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}

export async function GET() {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ videos: [] });
    }
    await connectDB();
    const docs = await CommercialVideo.find({}).sort({ order: 1, createdAt: -1 }).lean();
    return NextResponse.json({ videos: docs.map(serializeCommercialVideo) });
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
    const youtubeUrl = typeof body?.youtubeUrl === 'string' ? body.youtubeUrl.trim() : '';
    const thumbnailUrl = typeof body?.thumbnailUrl === 'string' ? body.thumbnailUrl.trim() : '';
    const thumbnailPublicId =
      typeof body?.thumbnailPublicId === 'string' ? body.thumbnailPublicId.trim() : '';

    if (!title || !youtubeUrl || !thumbnailUrl || !thumbnailPublicId) {
      return NextResponse.json(
        { error: 'Title, YouTube link, and thumbnail photo are required.' },
        { status: 400 }
      );
    }

    const ytId = extractYouTubeId(youtubeUrl);
    if (!ytId) {
      return NextResponse.json(
        { error: 'Invalid YouTube link. Please paste a valid YouTube video URL.' },
        { status: 400 }
      );
    }

    await connectDB();
    const first = await CommercialVideo.findOne({}).sort({ order: 1 }).select('order').lean();
    const nextOrder = typeof first?.order === 'number' ? first.order - 1 : 0;

    const created = await CommercialVideo.create({
      title,
      subtitle,
      youtubeUrl,
      ytId,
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
