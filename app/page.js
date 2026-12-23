import PhotoGrid from '@/components/PhotoGrid';
import { serializePhoto } from '@/lib/cloudinary-url';
import { connectDB } from '@/lib/db';
import Photo from '@/models/Photo';

export const revalidate = 3600;

const PAGE_SIZE = 20;

async function getInitialPhotos() {
  if (!process.env.MONGODB_URI) {
    return { photos: [], hasMore: false };
  }

  try {
    await connectDB();
    const docs = await Photo.find({})
      .sort({ order: 1, createdAt: -1 })
      .limit(PAGE_SIZE + 1)
      .lean();

    const hasMore = docs.length > PAGE_SIZE;
    const photos = docs.slice(0, PAGE_SIZE).map(serializePhoto);
    return { photos, hasMore };
  } catch (err) {
    console.error('HomePage getInitialPhotos error:', err);
    return { photos: [], hasMore: false };
  }
}

export default async function HomePage() {
  const { photos, hasMore } = await getInitialPhotos();

  return (
    <section className="view" id="v-home" aria-label="Home">
      <h1 className="kicker">Home</h1>
      <PhotoGrid
        initialPhotos={photos}
        initialHasMore={hasMore}
        pageSize={PAGE_SIZE}
      />
    </section>
  );
}
