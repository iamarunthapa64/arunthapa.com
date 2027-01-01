import mongoose from 'mongoose';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { deleteFromCloudinary } from '@/lib/cloudinary';
import { deleteFromR2 } from '@/lib/r2';
import { connectDB } from '@/lib/db';
import ProjectVideo from '@/models/ProjectVideo';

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
    if (!title) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    await connectDB();
    const updated = await ProjectVideo.findByIdAndUpdate(
      id,
      { $set: { title } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: 'Project video not found.' }, { status: 404 });
    }

    revalidatePath('/projects');
    revalidatePath(`/projects/${updated.projectSlug}`);
    revalidatePath('/admin');

    return NextResponse.json({ ok: true, title: updated.title });
  } catch (err) {
    console.error('PATCH /api/project-videos/[id] error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to update project video.' },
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
    const video = await ProjectVideo.findById(id);
    if (!video) {
      return NextResponse.json({ error: 'Project video not found.' }, { status: 404 });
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

    await ProjectVideo.findByIdAndDelete(id);

    revalidatePath('/projects');
    revalidatePath(`/projects/${video.projectSlug}`);
    revalidatePath('/admin');

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/project-videos/[id] error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to delete project video.' },
      { status: 500 }
    );
  }
}
