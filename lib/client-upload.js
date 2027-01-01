const MAX_WIDTH = 2500;
const MAX_BYTES = 10 * 1024 * 1024;
const CHUNK_SIZE = 20 * 1024 * 1024; // 20 MB per chunk for large videos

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

function formatUploadError(message, status) {
  if (message && /file size too large/i.test(message)) {
    return `${message} (Cloudinary's free plan limits videos to 100 MB — compress the video under 100 MB or upgrade your Cloudinary plan.)`;
  }
  return message || `Cloudinary upload failed (${status}).`;
}

function sendXhrChunk({
  blob,
  signed,
  resourceType,
  headers = {},
  onChunkProgress,
}) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', blob);
    formData.append('api_key', signed.apiKey);
    formData.append('timestamp', String(signed.timestamp));
    formData.append('signature', signed.signature);
    formData.append('folder', signed.folder);

    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${signed.cloudName}/${resourceType}/upload`
    );

    for (const [k, v] of Object.entries(headers)) {
      xhr.setRequestHeader(k, v);
    }

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onChunkProgress) {
        onChunkProgress(e.loaded);
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(formatUploadError(data?.error?.message, xhr.status)));
        }
      } catch {
        reject(new Error(`Cloudinary upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during Cloudinary upload.'));
    xhr.send(formData);
  });
}

export async function uploadToCloudinaryWithProgress(
  file,
  signed,
  onProgress,
  resourceType = 'image'
) {
  if (file.size <= CHUNK_SIZE) {
    return sendXhrChunk({
      blob: file,
      signed,
      resourceType,
      onChunkProgress: (loaded) => {
        if (onProgress) {
          onProgress(Math.min(100, Math.round((loaded / file.size) * 100)));
        }
      },
    });
  }

  const uniqueUploadId = `uqid-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  let start = 0;
  let lastResponse = null;

  while (start < file.size) {
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end);
    const chunkStart = start;

    lastResponse = await sendXhrChunk({
      blob: chunk,
      signed,
      resourceType,
      headers: {
        'X-Unique-Upload-Id': uniqueUploadId,
        'Content-Range': `bytes ${start}-${end - 1}/${file.size}`,
      },
      onChunkProgress: (loaded) => {
        if (onProgress) {
          const totalLoaded = Math.min(file.size, chunkStart + loaded);
          onProgress(Math.min(100, Math.round((totalLoaded / file.size) * 100)));
        }
      },
    });

    start = end;
  }

  return lastResponse;
}

export function uploadToR2WithProgress(file, uploadUrl, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type || 'video/mp4');

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`R2 upload failed (${xhr.status}). Check your R2 CORS policy.`));
      }
    };

    xhr.onerror = () =>
      reject(new Error('Network/CORS error during R2 upload. Check your R2 CORS policy.'));
    xhr.send(file);
  });
}
