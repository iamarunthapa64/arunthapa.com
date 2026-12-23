import mongoose from 'mongoose';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import CommercialVideo from '@/models/CommercialVideo';
import Photo from '@/models/Photo';
import ProjectVideo from '@/models/ProjectVideo';

const MODEL_MAP = {
  photos: { model: Photo, paths: ['/', '/admin'] },
  'project-videos': { model: ProjectVideo, paths: ['/projects', '/admin'] },
  'commercial-videos': { model: CommercialVideo, paths: ['/commercial', '/admin'] },
};

export async function PATCH(request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const type = body?.type;
    const orderedIds = body?.orderedIds;

    const target = MODEL_MAP[type];
    if (!target) {
      return NextResponse.json({ error: 'Invalid reorder type.' }, { status: 400 });
    }

    if (
      !Array.isArray(orderedIds) ||
      orderedIds.length === 0 ||
      orderedIds.some((id) => !mongoose.Types.ObjectId.isValid(id))
    ) {
      return NextResponse.json({ error: 'Invalid orderedIds array.' }, { status: 400 });
    }

    await connectDB();

    const ops = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { order: index } },
      },
    }));

    await target.model.bulkWrite(ops);

    for (const p of target.paths) {
      revalidatePath(p);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/reorder error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to save order.' },
      { status: 500 }
    );
  }
}
