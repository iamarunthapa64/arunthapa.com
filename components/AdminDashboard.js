'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import AdminVideoSection from '@/components/AdminVideoSection';
import {
  prepareImageForUpload,
  uploadToCloudinaryWithProgress,
} from '@/lib/client-upload';
import { useDragReorder } from '@/lib/useDragReorder';

export default function AdminDashboard({
  initialPhotos = [],
  initialVideos = [],
  initialCommercialVideos = [],
}) {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [photos, setPhotos] = useState(initialPhotos);
  const [queue, setQueue] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const { getDragProps, getCardClass, orderStatus } = useDragReorder({
    items: photos,
    setItems: setPhotos,
    type: 'photos',
    onError: setError,
  });

  function updateQueueItem(id, patch) {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  async function handleFilesSelected(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setError('');
    setUploading(true);

    const items = files.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      name: file.name,
      status: 'Preparing...',
      progress: 0,
    }));
    setQueue(items);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const itemId = items[i].id;

      try {
        updateQueueItem(itemId, { status: 'Resizing / compressing...' });
        const preparedFile = await prepareImageForUpload(file);

        updateQueueItem(itemId, { status: 'Signing upload...' });
        const signRes = await fetch('/api/cloudinary/sign', { method: 'POST' });
        const signed = await signRes.json().catch(() => ({}));
        if (!signRes.ok) {
          throw new Error(signed.error || 'Failed to sign upload.');
        }

        updateQueueItem(itemId, { status: 'Uploading...', progress: 0 });
        const uploaded = await uploadToCloudinaryWithProgress(
          preparedFile,
          signed,
          (pct) => updateQueueItem(itemId, { progress: pct })
        );

        updateQueueItem(itemId, { status: 'Saving...', progress: 100 });
        const saveRes = await fetch('/api/photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: uploaded.secure_url,
            publicId: uploaded.public_id,
            width: uploaded.width,
            height: uploaded.height,
          }),
        });
        const saved = await saveRes.json().catch(() => ({}));
        if (!saveRes.ok) {
          throw new Error(saved.error || 'Failed to save photo.');
        }

        setPhotos((prev) => [saved.photo, ...prev]);
        updateQueueItem(itemId, { status: 'Done', progress: 100 });
      } catch (err) {
        const msg = err?.message || 'Upload failed.';
        updateQueueItem(itemId, { status: `Error: ${msg}` });
        setError((prev) => (prev ? `${prev} | ${msg}` : msg));
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setUploading(false);
    router.refresh();
  }

  async function handleDelete(id) {
    setError('');
    setDeletingId(id);
    try {
      const res = await fetch(`/api/photos/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Delete failed.');
      }
      setPhotos((prev) => prev.filter((p) => p._id !== id));
      setConfirmDeleteId(null);
      router.refresh();
    } catch (err) {
      setError(err?.message || 'Failed to delete photo.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <div className="admin-wrap">
      <div className="admin-top">
        <h1>Photos ({photos.length})</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span className="admin-status">
            {orderStatus || (photos.length > 1 ? 'Drag cards to reorder' : '')}
          </span>
          <button
            type="button"
            className="admin-btn admin-btn-muted"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="admin-upload-box">
        <div className="admin-field">
          <label htmlFor="photo-upload">
            Upload photos (auto-resized to max 2500px wide &amp; under 10 MB)
          </label>
          <input
            ref={fileInputRef}
            id="photo-upload"
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            onChange={handleFilesSelected}
          />
        </div>

        {queue.length > 0 && (
          <div className="admin-queue" aria-live="polite">
            {queue.map((item) => (
              <div className="admin-queue-item" key={item.id}>
                <span>{item.name}</span>
                <span>
                  {item.status}
                  {item.status === 'Uploading...' ? ` (${item.progress}%)` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p className="admin-error" role="alert" style={{ marginBottom: '1.5rem' }}>
          {error}
        </p>
      )}

      {photos.length === 0 ? (
        <p className="admin-status">No photos uploaded yet.</p>
      ) : (
        <div className="admin-grid">
          {photos.map((photo, index) => (
            <div
              className={getCardClass(index)}
              key={photo._id}
              {...getDragProps(index)}
            >
              <div className="admin-card-img">
                <img
                  src={photo.gridUrl || photo.url}
                  alt=""
                  loading="lazy"
                  draggable={false}
                />
              </div>
              <div className="admin-card-actions">
                <span title="Drag to reorder">
                  ⋮⋮ {photo.width}×{photo.height}
                </span>
                {confirmDeleteId === photo._id ? (
                  <div style={{ display: 'flex', gap: '.4rem' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger"
                      disabled={deletingId === photo._id}
                      onClick={() => handleDelete(photo._id)}
                    >
                      {deletingId === photo._id ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-muted"
                      disabled={deletingId === photo._id}
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="admin-btn admin-btn-muted"
                    onClick={() => setConfirmDeleteId(photo._id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminVideoSection
        heading="Project Videos"
        apiPath="/api/project-videos"
        reorderType="project-videos"
        initialItems={initialVideos}
        allowMp4
        titlePlaceholder="e.g. Humayun's Tomb"
      />

      <AdminVideoSection
        heading="Commercial Videos"
        apiPath="/api/commercial-videos"
        reorderType="commercial-videos"
        initialItems={initialCommercialVideos}
        showSubtitle
        mp4Only
        titlePlaceholder="e.g. Client name"
      />
    </div>
  );
}
