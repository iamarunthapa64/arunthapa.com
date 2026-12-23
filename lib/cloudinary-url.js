export function cloudinaryTransform(url, transforms) {
  if (!url || typeof url !== 'string') return url;
  const marker = '/image/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;
  const prefix = url.slice(0, idx + marker.length);
  const rest = url.slice(idx + marker.length);
  return `${prefix}${transforms}/${rest}`;
}

export function serializePhoto(doc) {
  const url = doc.url;
  return {
    _id: String(doc._id),
    url,
    publicId: doc.publicId,
    width: doc.width,
    height: doc.height,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    gridUrl: cloudinaryTransform(url, 'f_auto,q_auto,w_800,c_limit'),
    srcSet: [
      `${cloudinaryTransform(url, 'f_auto,q_auto,w_400,c_limit')} 400w`,
      `${cloudinaryTransform(url, 'f_auto,q_auto,w_800,c_limit')} 800w`,
      `${cloudinaryTransform(url, 'f_auto,q_auto,w_1200,c_limit')} 1200w`,
    ].join(', '),
    lightboxUrl: cloudinaryTransform(url, 'f_auto,q_auto,w_2000,c_limit'),
  };
}
