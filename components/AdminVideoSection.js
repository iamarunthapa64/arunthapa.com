'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import {
  prepareImageForUpload,
  uploadToCloudinaryWithProgress,
} from '@/lib/client-upload';
import { useDragReorder } from '@/lib/useDragReorder';
import { extractYouTubeId } from '@/lib/youtube';

export default function AdminVideoSection({
  heading,
  apiPath,
  reorderType,
  initialItems = [],
  showSubtitle = false,
  titlePlaceholder = 'e.g. Video title',
}) {
  const router = useRouter();
  const thumbInputRef = useRef(null);

  const [items, setItems] = useState(initialItems);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [thumbFile, setThumbFile] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const { getDragProps, getCardClass, orderStatus } = useDragReorder({
    items,
    setItems,
    type: reorderType,
    onError: setError,
  });

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    setStatus('');

    if (!title.trim()) {
      setError('Please enter a title.');
      return;
    }
    if (!extractYouTubeId(youtubeUrl)) {
      setError('Please enter a valid YouTube link.');
      return;
    }
    if (!thumbFile) {
      setError('Please select a thumbnail photo.');
      return;
    }

    setAdding(true);
    try {
      setStatus('Preparing thumbnail...');
      const preparedThumb = await prepareImageForUpload(thumbFile);

      setStatus('Signing upload...');
      const signRes = await fetch('/api/cloudinary/sign', { method: 'POST' });
      const signed = await signRes.json().catch(() => ({}));
      if (!signRes.ok) {
        throw new Error(signed.error || 'Failed to sign upload.');
      }

      setStatus('Uploading thumbnail (0%)...');
      const uploaded = await uploadToCloudinaryWithProgress(
        preparedThumb,
        signed,
        (pct) => setStatus(`Uploading thumbnail (${pct}%)...`)
      );

      setStatus('Saving...');
      const payload = {
        title: title.trim(),
        youtubeUrl: youtubeUrl.trim(),
        thumbnailUrl: uploaded.secure_url,
        thumbnailPublicId: uploaded.public_id,
      };
      if (showSubtitle) {
        payload.subtitle = subtitle.trim();
      }

      const saveRes = await fetch(apiPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const saved = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok) {
        throw new Error(saved.error || 'Failed to save video.');
      }

      setItems((prev) => [saved.video, ...prev]);
      setTitle('');
      setSubtitle('');
      setYoutubeUrl('');
      setThumbFile(null);
      if (thumbInputRef.current) {
        thumbInputRef.current.value = '';
      }
      setStatus('Added!');
      router.refresh();
    } catch (err) {
      setError(err?.message || 'Failed to add video.');
      setStatus('');
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id) {
    setError('');
    setDeletingId(id);
    try {
      const res = await fetch(`${apiPath}/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Delete failed.');
      }
      setItems((prev) => prev.filter((item) => item._id !== id));
      setConfirmDeleteId(null);
      router.refresh();
    } catch (err) {
      setError(err?.message || 'Failed to delete video.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="admin-top" style={{ marginTop: '4rem' }}>
        <h1>
          {heading} ({items.length})
        </h1>
        {orderStatus && <span className="admin-status">{orderStatus}</span>}
      </div>

      <form className="admin-upload-box" onSubmit={handleAdd}>
        <div className="admin-field">
          <label htmlFor={`${apiPath}-title`}>Title</label>
          <input
            id={`${apiPath}-title`}
            type="text"
            placeholder={titlePlaceholder}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={adding}
            required
          />
        </div>

        {showSubtitle && (
          <div className="admin-field">
            <label htmlFor={`${apiPath}-subtitle`}>Subtitle (optional)</label>
            <input
              id={`${apiPath}-subtitle`}
              type="text"
              placeholder="e.g. Food and beverage, 1 min"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              disabled={adding}
            />
          </div>
        )}

        <div className="admin-field">
          <label htmlFor={`${apiPath}-youtube`}>YouTube link</label>
          <input
            id={`${apiPath}-youtube`}
            type="url"
            placeholder="https://youtu.be/... or https://www.youtube.com/watch?v=..."
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            disabled={adding}
            required
          />
        </div>

        <div className="admin-field">
          <label htmlFor={`${apiPath}-thumb`}>Thumbnail photo</label>
          <input
            ref={thumbInputRef}
            id={`${apiPath}-thumb`}
            type="file"
            accept="image/*"
            disabled={adding}
            onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
            required
          />
        </div>

        {status && (
          <p className="admin-status" aria-live="polite">
            {status}
          </p>
        )}

        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}

        <div>
          <button type="submit" className="admin-btn" disabled={adding}>
            {adding ? 'Adding...' : 'Add video'}
          </button>
        </div>
      </form>

      {items.length === 0 ? (
        <p className="admin-status">No videos added yet.</p>
      ) : (
        <div className="admin-grid">
          {items.map((item, index) => (
            <div
              className={getCardClass(index)}
              key={item._id}
              {...getDragProps(index)}
            >
              <div className="admin-card-img" style={{ aspectRatio: '16/9' }}>
                <img
                  src={item.thumbUrl || item.thumbnailUrl}
                  alt=""
                  loading="lazy"
                  draggable={false}
                />
              </div>
              <div style={{ fontSize: '.9rem' }}>
                {item.title}
                {item.subtitle ? (
                  <div style={{ fontSize: '.8rem', color: 'var(--muted)' }}>
                    {item.subtitle}
                  </div>
                ) : null}
              </div>
              <div className="admin-card-actions">
                <span>YouTube</span>
                {confirmDeleteId === item._id ? (
                  <div style={{ display: 'flex', gap: '.4rem' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger"
                      disabled={deletingId === item._id}
                      onClick={() => handleDelete(item._id)}
                    >
                      {deletingId === item._id ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-muted"
                      disabled={deletingId === item._id}
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="admin-btn admin-btn-muted"
                    onClick={() => setConfirmDeleteId(item._id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
