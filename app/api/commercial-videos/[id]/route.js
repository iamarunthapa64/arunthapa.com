import mongoose from 'mongoose';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { deleteFromCloudinary } from '@/lib/cloudinary';
import { connectDB } from '@/lib/db';
import CommercialVideo from '@/models/CommercialVideo';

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

    // Delete assets from Cloudinary first, then from MongoDB.
    await deleteFromCloudinary(video.thumbnailPublicId, 'image');
    if (video.videoPublicId) {
      await deleteFromCloudinary(video.videoPublicId, 'video');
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
