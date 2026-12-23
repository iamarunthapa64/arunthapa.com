import Link from 'next/link';
import { notFound } from 'next/navigation';
import VideoPopup from '@/components/VideoPopup';
import { getProjectBySlug, projects } from '@/data/portfolio';
import { cloudinaryTransform } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import ProjectVideo from '@/models/ProjectVideo';

export const revalidate = 3600;

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: 'Project — Arun Thapa' };
  return { title: `${project.title} — Arun Thapa` };
}

async function getDbVideosForProject(slug) {
  if (!process.env.MONGODB_URI) return [];
  try {
    await connectDB();
    const docs = await ProjectVideo.find({ projectSlug: slug })
      .sort({ createdAt: -1 })
      .lean();
    return docs.map((doc) => ({
      id: String(doc._id),
      title: doc.title,
      ytId: doc.ytId,
      href: doc.youtubeUrl,
      thumbUrl: cloudinaryTransform(doc.thumbnailUrl, 'f_auto,q_auto,w_1200,c_limit'),
    }));
  } catch (err) {
    console.error('getDbVideosForProject error:', err);
    return [];
  }
}

export default async function ProjectDetailPage({ params }) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const dbVideos = await getDbVideosForProject(slug);
  const items = [...dbVideos, ...project.items];

  return (
    <section className="view" aria-label={project.ariaLabel}>
      <p className="back">
        <Link href="/projects" aria-label="Back to projects">
          &lt; back
        </Link>
      </p>
      <h1 className="ptitle">{project.title}</h1>
      <p className="pdesc">{project.description}</p>
      <VideoPopup items={items} />
    </section>
  );
}
