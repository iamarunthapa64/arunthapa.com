import VideoPopup from '@/components/VideoPopup';
import { projects } from '@/data/portfolio';
import { cloudinaryTransform } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import ProjectVideo from '@/models/ProjectVideo';

export const revalidate = 3600;

export const metadata = {
  title: 'Projects — Arun Thapa',
};

async function getAllProjectVideos() {
  if (!process.env.MONGODB_URI) return [];
  try {
    await connectDB();
    const docs = await ProjectVideo.find({}).sort({ order: 1, createdAt: -1 }).lean();
    return docs.map((doc) => ({
      id: String(doc._id),
      title: doc.title,
      videoType: doc.videoType || 'youtube',
      ytId: doc.ytId || '',
      videoUrl: doc.videoUrl || '',
      href: doc.youtubeUrl || doc.videoUrl || '#',
      thumbUrl: cloudinaryTransform(doc.thumbnailUrl, 'f_auto,q_auto,w_1200,c_limit'),
    }));
  } catch (err) {
    console.error('ProjectsPage getAllProjectVideos error:', err);
    return [];
  }
}

export default async function ProjectsPage() {
  const dbVideos = await getAllProjectVideos();
  const staticItems = projects.flatMap((p) => p.items);
  const items = [...dbVideos, ...staticItems];

  return (
    <section className="view" id="v-projects" aria-label="Projects">
      <h1 className="kicker">Projects</h1>
      <VideoPopup items={items} usePlyr columns={2} aspect="16/9" />
    </section>
  );
}
