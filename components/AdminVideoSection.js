'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import {
  prepareImageForUpload,
  uploadToCloudinaryWithProgress,
  uploadToR2WithProgress,
} from '@/lib/client-upload';
import { useDragReorder } from '@/lib/useDragReorder';
import { extractYouTubeId } from '@/lib/youtube';

export default function AdminVideoSection({
  heading,
  apiPath,
  reorderType,
  initialItems = [],
  showSubtitle = false,
  allowMp4 = false,
  mp4Only = false,
  titlePlaceholder = 'e.g. Video title',
}) {
  const router = useRouter();
  const thumbInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const [items, setItems] = useState(initialItems);
  const [videoType, setVideoType] = useState(mp4Only ? 'mp4' : 'youtube');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [thumbFile, setThumbFile] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const { getDragProps, getCardClass, orderStatus } = useDragReorder({
    items,
    setItems,
    type: reorderType,
    onError: setError,
  });

  const activeType = mp4Only ? 'mp4' : videoType;

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    setStatus('');

    if (!title.trim()) {
      setError('Please enter a title.');
      return;
    }
    if (activeType === 'youtube' && !extractYouTubeId(youtubeUrl)) {
      setError('Please enter a valid YouTube link.');
      return;
    }
    if (activeType === 'mp4' && !videoFile) {
      setError('Please select a video file to upload.');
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
      const uploadedThumb = await uploadToCloudinaryWithProgress(
        preparedThumb,
        signed,
        (pct) => setStatus(`Uploading thumbnail (${pct}%)...`),
        'image'
      );

      let videoUrl = '';
      let videoPublicId = '';
      if (activeType === 'mp4') {
        setStatus('Preparing video upload...');
        const r2SignRes = await fetch('/api/r2/sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: videoFile.name,
            contentType: videoFile.type || 'video/mp4',
          }),
        });
        const r2Signed = await r2SignRes.json().catch(() => ({}));

        if (r2SignRes.ok && r2Signed.uploadUrl) {
          setStatus('Uploading video to R2 (0%)...');
          await uploadToR2WithProgress(videoFile, r2Signed.uploadUrl, (pct) =>
            setStatus(`Uploading video to R2 (${pct}%)...`)
          );
          videoUrl = r2Signed.publicUrl;
          videoPublicId = r2Signed.videoPublicId;
        } else if (r2SignRes.status === 501) {
          if (videoFile.size > 100 * 1024 * 1024) {
            throw new Error(
              'Video is over 100 MB. Add your Cloudflare R2 credentials to .env to upload videos larger than 100 MB.'
            );
          }
          setStatus('Signing video upload...');
          const videoSignRes = await fetch('/api/cloudinary/sign', { method: 'POST' });
          const videoSigned = await videoSignRes.json().catch(() => ({}));
          if (!videoSignRes.ok) {
            throw new Error(videoSigned.error || 'Failed to sign video upload.');
          }

          setStatus('Uploading video (0%)...');
          const uploadedVideo = await uploadToCloudinaryWithProgress(
            videoFile,
            videoSigned,
            (pct) => setStatus(`Uploading video (${pct}%)...`),
            'video'
          );
          videoUrl = uploadedVideo.secure_url;
          videoPublicId = uploadedVideo.public_id;
        } else {
          throw new Error(r2Signed.error || 'Failed to sign R2 video upload.');
        }
      }

      setStatus('Saving...');
      const payload = {
        title: title.trim(),
        videoType: activeType,
        thumbnailUrl: uploadedThumb.secure_url,
        thumbnailPublicId: uploadedThumb.public_id,
      };
      if (activeType === 'youtube') {
        payload.youtubeUrl = youtubeUrl.trim();
      } else {
        payload.videoUrl = videoUrl;
        payload.videoPublicId = videoPublicId;
      }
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
      setVideoFile(null);
      setThumbFile(null);
      if (thumbInputRef.current) thumbInputRef.current.value = '';
      if (videoInputRef.current) videoInputRef.current.value = '';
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

  function startEdit(item) {
    setError('');
    setConfirmDeleteId(null);
    setEditingId(item._id);
    setEditTitle(item.title || '');
    setEditSubtitle(item.subtitle || '');
  }

  async function handleSaveEdit(id) {
    if (!editTitle.trim()) {
      setError('Title cannot be empty.');
      return;
    }
    setError('');
    setSavingEdit(true);
    try {
      const payload = { title: editTitle.trim() };
      if (showSubtitle) {
        payload.subtitle = editSubtitle.trim();
      }
      const res = await fetch(`${apiPath}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update.');
      }
      setItems((prev) =>
        prev.map((item) =>
          item._id === id
            ? {
                ...item,
                title: data.title,
                ...(showSubtitle ? { subtitle: data.subtitle ?? '' } : {}),
              }
            : item
        )
      );
      setEditingId(null);
      router.refresh();
    } catch (err) {
      setError(err?.message || 'Failed to update.');
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <>
      <div className="admin-top" style={{ marginTop: '4rem' }}>
        <h1>
          {heading} ({items.length})
        </h1>
        <span className="admin-status">
          {orderStatus || (items.length > 1 ? 'Drag cards to reorder' : '')}
        </span>
      </div>

      <form className="admin-upload-box" onSubmit={handleAdd}>
        {allowMp4 && !mp4Only && (
          <div className="admin-field">
            <label htmlFor={`${apiPath}-type`}>Source</label>
            <select
              id={`${apiPath}-type`}
              value={videoType}
              onChange={(e) => setVideoType(e.target.value)}
              disabled={adding}
            >
              <option value="youtube">YouTube video</option>
              <option value="mp4">Upload video (MP4)</option>
            </select>
          </div>
        )}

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

        {activeType === 'youtube' ? (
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
        ) : (
          <div className="admin-field">
            <label htmlFor={`${apiPath}-mp4`}>Video file (.mp4 / .mov / .webm)</label>
            <input
              ref={videoInputRef}
              id={`${apiPath}-mp4`}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,video/*"
              disabled={adding}
              onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
              required
            />
          </div>
        )}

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
              <div
                className="admin-card-img"
                style={{ aspectRatio: mp4Only ? '4/3' : '16/9' }}
              >
                <img
                  src={item.thumbUrl || item.thumbnailUrl}
                  alt=""
                  loading="lazy"
                  draggable={false}
                />
              </div>
              {editingId === item._id ? (
                <div style={{ display: 'grid', gap: '.45rem' }}>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    disabled={savingEdit}
                    aria-label="Edit title"
                    style={{
                      font: 'inherit',
                      fontSize: '.85rem',
                      padding: '.3rem .45rem',
                      border: '1px solid var(--line)',
                    }}
                  />
                  {showSubtitle && (
                    <input
                      type="text"
                      value={editSubtitle}
                      onChange={(e) => setEditSubtitle(e.target.value)}
                      disabled={savingEdit}
                      placeholder="Subtitle (optional)"
                      aria-label="Edit subtitle"
                      style={{
                        font: 'inherit',
                        fontSize: '.8rem',
                        padding: '.3rem .45rem',
                        border: '1px solid var(--line)',
                      }}
                    />
                  )}
                  <div style={{ display: 'flex', gap: '.4rem' }}>
                    <button
                      type="button"
                      className="admin-btn"
                      disabled={savingEdit}
                      onClick={() => handleSaveEdit(item._id)}
                    >
                      {savingEdit ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-muted"
                      disabled={savingEdit}
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '.9rem' }}>
                  {item.title}
                  {item.subtitle ? (
                    <div style={{ fontSize: '.8rem', color: 'var(--muted)' }}>
                      {item.subtitle}
                    </div>
                  ) : null}
                </div>
              )}
              <div className="admin-card-actions">
                <span title="Drag to reorder">
                  ⋮⋮ {item.videoType === 'mp4' ? 'Uploaded MP4' : 'YouTube'}
                </span>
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
                  <div style={{ display: 'flex', gap: '.4rem' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-muted"
                      onClick={() => startEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-muted"
                      onClick={() => setConfirmDeleteId(item._id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
