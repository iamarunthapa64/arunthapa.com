import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { cloudinaryTransform } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import { extractYouTubeId } from '@/lib/youtube';
import ProjectVideo from '@/models/ProjectVideo';

function serializeProjectVideo(doc) {
  return {
    _id: String(doc._id),
    projectSlug: doc.projectSlug,
    title: doc.title,
    youtubeUrl: doc.youtubeUrl,
    ytId: doc.ytId,
    thumbnailUrl: doc.thumbnailUrl,
    thumbUrl: cloudinaryTransform(doc.thumbnailUrl, 'f_auto,q_auto,w_1200,c_limit'),
    thumbnailPublicId: doc.thumbnailPublicId,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}

export async function GET(request) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ videos: [] });
    }
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');

    await connectDB();
    const filter = slug ? { projectSlug: slug } : {};
    const docs = await ProjectVideo.find(filter).sort({ order: 1, createdAt: -1 }).lean();

    return NextResponse.json({ videos: docs.map(serializeProjectVideo) });
  } catch (err) {
    console.error('GET /api/project-videos error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch project videos.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const projectSlug =
      typeof body?.projectSlug === 'string' && body.projectSlug.trim()
        ? body.projectSlug.trim()
        : 'projects';
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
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
    const first = await ProjectVideo.findOne({}).sort({ order: 1 }).select('order').lean();
    const nextOrder = typeof first?.order === 'number' ? first.order - 1 : 0;

    const created = await ProjectVideo.create({
      projectSlug,
      title,
      youtubeUrl,
      ytId,
      thumbnailUrl,
      thumbnailPublicId,
      order: nextOrder,
    });

    revalidatePath('/projects');
    revalidatePath(`/projects/${projectSlug}`);
    revalidatePath('/admin');

    return NextResponse.json(
      { video: serializeProjectVideo(created.toObject()) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/project-videos error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to save project video.' },
      { status: 500 }
    );
  }
}
