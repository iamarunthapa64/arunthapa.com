import { redirect } from 'next/navigation';
import AdminDashboard from '@/components/AdminDashboard';
import { getAdminSession } from '@/lib/auth';
import { cloudinaryTransform, serializePhoto } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import CommercialVideo from '@/models/CommercialVideo';
import Photo from '@/models/Photo';
import ProjectVideo from '@/models/ProjectVideo';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin — Arun Thapa',
};

function serializeVideoDoc(doc) {
  return {
    _id: String(doc._id),
    title: doc.title,
    subtitle: doc.subtitle || '',
    videoType: doc.videoType || 'youtube',
    youtubeUrl: doc.youtubeUrl || '',
    ytId: doc.ytId || '',
    videoUrl: doc.videoUrl || '',
    thumbnailUrl: doc.thumbnailUrl,
    thumbUrl: cloudinaryTransform(doc.thumbnailUrl, 'f_auto,q_auto,w_800,c_limit'),
    thumbnailPublicId: doc.thumbnailPublicId,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  let photos = [];
  let projectVideos = [];
  let commercialVideos = [];

  if (process.env.MONGODB_URI) {
    await connectDB();
    const [photoDocs, projectDocs, commercialDocs] = await Promise.all([
      Photo.find({}).sort({ order: 1, createdAt: -1 }).lean(),
      ProjectVideo.find({}).sort({ order: 1, createdAt: -1 }).lean(),
      CommercialVideo.find({}).sort({ order: 1, createdAt: -1 }).lean(),
    ]);

    photos = photoDocs.map(serializePhoto);
    projectVideos = projectDocs.map(serializeVideoDoc);
    commercialVideos = commercialDocs.map(serializeVideoDoc);
  }

  return (
    <section className="view" aria-label="Admin dashboard">
      <AdminDashboard
        initialPhotos={photos}
        initialVideos={projectVideos}
        initialCommercialVideos={commercialVideos}
      />
    </section>
  );
}
