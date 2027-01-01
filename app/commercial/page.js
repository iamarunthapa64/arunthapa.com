import VideoPopup from '@/components/VideoPopup';
import { commercialWork } from '@/data/portfolio';
import { cloudinaryTransform } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import CommercialVideo from '@/models/CommercialVideo';

export const revalidate = 3600;

export const metadata = {
  title: 'Commercial — Arun Thapa',
};

const PAGE_SIZE = 4;

async function getCommercialVideos() {
  if (!process.env.MONGODB_URI) return { videos: [], hasMore: false };
  try {
    await connectDB();
    const docs = await CommercialVideo.find({})
      .sort({ order: 1, createdAt: -1 })
      .limit(PAGE_SIZE + 1)
      .lean();
    const hasMore = docs.length > PAGE_SIZE;
    const videos = docs.slice(0, PAGE_SIZE).map((doc) => ({
      id: String(doc._id),
      title: doc.title,
      subtitle: doc.subtitle || '',
      videoType: doc.videoType || (doc.videoUrl ? 'mp4' : 'youtube'),
      videoUrl: doc.videoUrl || '',
      ytId: doc.ytId || '',
      href: doc.videoUrl || doc.youtubeUrl || '#',
      thumbUrl: cloudinaryTransform(doc.thumbnailUrl, 'f_auto,q_auto,w_1200,c_limit'),
    }));
    return { videos, hasMore };
  } catch (err) {
    console.error('CommercialPage getCommercialVideos error:', err);
    return { videos: [], hasMore: false };
  }
}

export default async function CommercialPage() {
  const { videos, hasMore } = await getCommercialVideos();
  const items = [...videos, ...commercialWork];

  return (
    <section className="view" id="v-commercial" aria-label="Commercial">
      <h1 className="kicker">Commercial</h1>
      <VideoPopup
        items={items}
        usePlyr
        autoPlayMuted
        columns={2}
        aspect="4/3"
        initialHasMore={hasMore}
        loadMoreUrl="/api/commercial-videos"
        pageSize={PAGE_SIZE}
      />
    </section>
  );
}
