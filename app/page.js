import PhotoGrid from '@/components/PhotoGrid';
import { serializePhoto } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import Photo from '@/models/Photo';

export const revalidate = 3600;

async function getInitialPhotos() {
  if (!process.env.MONGODB_URI) {
    return [];
  }

  try {
    await connectDB();
    const docs = await Photo.find({})
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return docs.map(serializePhoto);
  } catch (err) {
    console.error('HomePage getInitialPhotos error:', err);
    return [];
  }
}

export default async function HomePage() {
  const photos = await getInitialPhotos();

  return (
    <section className="view" id="v-home" aria-label="Home">
      <h1 className="kicker">Home</h1>
      <PhotoGrid initialPhotos={photos} />
    </section>
  );
}
