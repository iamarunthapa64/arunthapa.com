const MAX_WIDTH = 2500;
const MAX_BYTES = 10 * 1024 * 1024;

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Failed to encode image.'));
        else resolve(blob);
      },
      type,
      quality
    );
  });
}

export async function prepareImageForUpload(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const needsResize = bitmap.width > MAX_WIDTH;
    const needsCompress = file.size > MAX_BYTES;

    if (!needsResize && !needsCompress) {
      return file;
    }

    const targetWidth = needsResize ? MAX_WIDTH : bitmap.width;
    const targetHeight = Math.round(bitmap.height * (targetWidth / bitmap.width));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    const qualities = [0.9, 0.82, 0.74, 0.65, 0.55];
    let blob = null;
    for (const q of qualities) {
      blob = await canvasToBlob(canvas, 'image/jpeg', q);
      if (blob.size <= MAX_BYTES) break;
    }

    if (!blob || blob.size > MAX_BYTES) {
      throw new Error(`"${file.name}" could not be compressed under 10 MB.`);
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  } finally {
    bitmap.close();
  }
}

export function uploadToCloudinaryWithProgress(
  file,
  signed,
  onProgress,
  resourceType = 'image'
) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signed.apiKey);
    formData.append('timestamp', String(signed.timestamp));
    formData.append('signature', signed.signature);
    formData.append('folder', signed.folder);

    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${signed.cloudName}/${resourceType}/upload`
    );

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data?.error?.message || `Cloudinary upload failed (${xhr.status}).`));
        }
      } catch {
        reject(new Error(`Cloudinary upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during Cloudinary upload.'));
    xhr.send(formData);
  });
}
