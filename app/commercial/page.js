import VideoPopup from '@/components/VideoPopup';
import { commercialWork } from '@/data/portfolio';
import { cloudinaryTransform } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import CommercialVideo from '@/models/CommercialVideo';

export const revalidate = 3600;

export const metadata = {
  title: 'Commercial — Arun Thapa',
};

async function getCommercialVideos() {
  if (!process.env.MONGODB_URI) return [];
  try {
    await connectDB();
    const docs = await CommercialVideo.find({})
      .sort({ order: 1, createdAt: -1 })
      .lean();
    return docs.map((doc) => ({
      id: String(doc._id),
      title: doc.title,
      subtitle: doc.subtitle || '',
      videoType: doc.videoType || (doc.videoUrl ? 'mp4' : 'youtube'),
      videoUrl: doc.videoUrl || '',
      ytId: doc.ytId || '',
      href: doc.videoUrl || doc.youtubeUrl || '#',
      thumbUrl: cloudinaryTransform(doc.thumbnailUrl, 'f_auto,q_auto,w_1200,c_limit'),
    }));
  } catch (err) {
    console.error('CommercialPage getCommercialVideos error:', err);
    return [];
  }
}

export default async function CommercialPage() {
  const videos = await getCommercialVideos();
  const items = [...videos, ...commercialWork];

  return (
    <section className="view" id="v-commercial" aria-label="Commercial">
      <h1 className="kicker">Commercial</h1>
      <VideoPopup
        items={items}
        usePlyr
        playOnHover
        columns={2}
        aspect="4/3"
      />
    </section>
  );
}
