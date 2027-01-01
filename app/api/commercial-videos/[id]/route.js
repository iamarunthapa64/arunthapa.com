import mongoose from 'mongoose';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { deleteFromCloudinary } from '@/lib/cloudinary';
import { deleteFromR2 } from '@/lib/r2';
import { connectDB } from '@/lib/db';
import CommercialVideo from '@/models/CommercialVideo';

export async function PATCH(request, { params }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: 'Invalid video ID.' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const subtitle = typeof body?.subtitle === 'string' ? body.subtitle.trim() : undefined;
    if (!title) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    const update = { title };
    if (subtitle !== undefined) {
      update.subtitle = subtitle;
    }

    await connectDB();
    const updated = await CommercialVideo.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: 'Commercial video not found.' }, { status: 404 });
    }

    revalidatePath('/commercial');
    revalidatePath('/admin');

    return NextResponse.json({
      ok: true,
      title: updated.title,
      subtitle: updated.subtitle || '',
    });
  } catch (err) {
    console.error('PATCH /api/commercial-videos/[id] error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to update commercial video.' },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: 'Invalid video ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const video = await CommercialVideo.findById(id);
    if (!video) {
      return NextResponse.json({ error: 'Commercial video not found.' }, { status: 404 });
    }

    // Delete assets from storage first, then from MongoDB.
    await deleteFromCloudinary(video.thumbnailPublicId, 'image');
    if (video.videoPublicId) {
      if (video.videoPublicId.startsWith('r2:')) {
        await deleteFromR2(video.videoPublicId);
      } else {
        await deleteFromCloudinary(video.videoPublicId, 'video');
      }
    }

    await CommercialVideo.findByIdAndDelete(id);

    revalidatePath('/commercial');
    revalidatePath('/admin');

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/commercial-videos/[id] error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to delete commercial video.' },
      { status: 500 }
    );
  }
}
