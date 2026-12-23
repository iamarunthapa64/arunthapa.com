'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export default function PhotoGrid({ initialPhotos = [], initialHasMore = false, pageSize = 20 }) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);

  const [activeIndex, setActiveIndex] = useState(null);
  const [fading, setFading] = useState(false);
  const closeBtnRef = useRef(null);
  const busyRef = useRef(false);
  const fadeTimerRef = useRef(null);

  const isOpen = activeIndex !== null;

  const openLightbox = useCallback((index) => {
    setActiveIndex(index);
    setFading(false);
    busyRef.current = false;
  }, []);

  const closeLightbox = useCallback(() => {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    busyRef.current = false;
    setFading(false);
    setActiveIndex(null);
  }, []);

  const stepLightbox = useCallback(
    (delta) => {
      if (photos.length < 2 || busyRef.current || activeIndex === null) return;
      busyRef.current = true;
      setFading(true);
      const nextIndex = (activeIndex + delta + photos.length) % photos.length;
      fadeTimerRef.current = setTimeout(() => {
        setActiveIndex(nextIndex);
        requestAnimationFrame(() => {
          setFading(false);
          busyRef.current = false;
        });
      }, 250);
    },
    [activeIndex, photos.length]
  );

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      closeBtnRef.current?.focus();
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeLightbox, stepLightbox]);

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/photos?skip=${photos.length}&limit=${pageSize}`);
      if (!res.ok) throw new Error('Failed to load more photos');
      const data = await res.json();
      setPhotos((prev) => [...prev, ...(data.photos || [])]);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  }

  const currentPhoto = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <>
      <div className="photos">
        {photos.map((photo, index) => (
          <div className="ph" key={photo._id || photo.publicId || index}>
            {photo.thumbClass && !photo.gridUrl && !photo.url ? (
              <i className={photo.thumbClass} />
            ) : (
              <img
                src={photo.gridUrl || photo.url}
                srcSet={photo.srcSet || undefined}
                sizes="(max-width: 900px) 50vw, 33vw"
                width={photo.width || undefined}
                height={photo.height || undefined}
                alt=""
                loading={index < 6 ? 'eager' : 'lazy'}
                decoding="async"
                tabIndex={0}
                role="button"
                aria-label="View photo full screen"
                onClick={() => openLightbox(index)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openLightbox(index);
                  }
                }}
              />
            )}
          </div>
        ))}
      </div>

      {hasMore && (
        <div className="load-more-wrap">
          <button
            type="button"
            className="load-more"
            onClick={handleLoadMore}
            disabled={loadingMore}
          >
            {loadingMore ? 'loading...' : 'load more'}
          </button>
        </div>
      )}

      <div
        className="lb"
        id="lb"
        hidden={!isOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Photo viewer"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeLightbox();
        }}
      >
        <button
          ref={closeBtnRef}
          type="button"
          className="lb-x"
          aria-label="Close photo"
          onClick={closeLightbox}
        >
          &times;
        </button>
        {currentPhoto && (
          <img
            src={currentPhoto.lightboxUrl || currentPhoto.url}
            alt=""
            className={fading ? 'fading' : undefined}
          />
        )}
      </div>
    </>
  );
}
