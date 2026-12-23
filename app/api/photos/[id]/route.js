import mongoose from 'mongoose';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { deleteFromCloudinary } from '@/lib/cloudinary';
import { connectDB } from '@/lib/db';
import Photo from '@/models/Photo';

export async function DELETE(_request, { params }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: 'Invalid photo ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const photo = await Photo.findById(id);
    if (!photo) {
      return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
    }

    // Delete from Cloudinary first, then from MongoDB.
    await deleteFromCloudinary(photo.publicId);
    await Photo.findByIdAndDelete(id);

    revalidatePath('/');
    revalidatePath('/admin');

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/photos/[id] error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to delete photo.' },
      { status: 500 }
    );
  }
}
