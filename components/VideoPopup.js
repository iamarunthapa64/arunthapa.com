'use client';

import { useState } from 'react';
import PlyrYouTube from '@/components/PlyrYouTube';

export default function VideoPopup({
  items: initialItems = [],
  usePlyr = false,
  playOnHover = false,
  columns = 3,
  aspect = '16/9',
  initialHasMore = false,
  loadMoreUrl = '',
  pageSize = 4,
}) {
  const [items, setItems] = useState(initialItems);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [playingId, setPlayingId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [activatedIds, setActivatedIds] = useState({});

  async function handleLoadMore() {
    if (loadingMore || !hasMore || !loadMoreUrl) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`${loadMoreUrl}?skip=${items.length}&limit=${pageSize}`);
      if (!res.ok) throw new Error('Failed to load more videos');
      const data = await res.json();
      const mapped = (data.videos || []).map((doc) => ({
        id: doc._id,
        title: doc.title,
        subtitle: doc.subtitle || '',
        videoType: doc.videoType || 'youtube',
        ytId: doc.ytId || '',
        videoUrl: doc.videoUrl || '',
        href: doc.youtubeUrl || doc.videoUrl || '#',
        thumbUrl: doc.thumbUrl || doc.thumbnailUrl,
      }));
      setItems((prev) => [...prev, ...mapped]);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  }

  const containerClass = columns === 2 ? 'grid grid-2' : 'grid';
  const stillClass = aspect === '4/3' ? 'still still-4x3' : 'still';

  return (
    <>
      <div className={containerClass}>
        {items.map((item) => {
          const isMp4 = item.videoType === 'mp4' && Boolean(item.videoUrl);
          const isYt = Boolean(item.ytId);
          const isPlayable = isMp4 || isYt;

          const isHoverMounted = playOnHover && Boolean(activatedIds[item.id]);
          const isHovered = playOnHover && hoveredId === item.id;
          const isClickPlaying = !playOnHover && playingId === item.id;
          const showPlayer = isPlayable && (isHoverMounted || isClickPlaying);

          if (isPlayable) {
            return (
              <div
                key={item.id}
                className="film"
                onMouseEnter={() => {
                  if (!playOnHover) return;
                  setHoveredId(item.id);
                  setActivatedIds((prev) =>
                    prev[item.id] ? prev : { ...prev, [item.id]: true }
                  );
                }}
                onMouseLeave={() => {
                  if (!playOnHover) return;
                  setHoveredId((prev) => (prev === item.id ? null : prev));
                }}
              >
                {showPlayer ? (
                  <span className={stillClass}>
                    {usePlyr || isMp4 ? (
                      <PlyrYouTube
                        ytId={item.ytId}
                        videoUrl={item.videoUrl}
                        poster={item.thumbUrl}
                        title={item.title}
                        muted={playOnHover}
                        loop={playOnHover}
                        playing={playOnHover ? isHovered : true}
                      />
                    ) : (
                      <iframe
                        src={`https://www.youtube.com/embed/${item.ytId}?autoplay=1&rel=0&modestbranding=1&fs=1`}
                        title={item.title}
                        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                        allowFullScreen
                      />
                    )}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="film-btn"
                    aria-label={`Play ${item.title}`}
                    onClick={() => {
                      if (playOnHover) {
                        setActivatedIds((prev) => ({ ...prev, [item.id]: true }));
                        setHoveredId(item.id);
                      } else {
                        setPlayingId(item.id);
                      }
                    }}
                  >
                    <span className={stillClass}>
                      {item.thumbUrl ? (
                        <img src={item.thumbUrl} alt="" loading="lazy" />
                      ) : (
                        <i className={item.thumbClass || 't4'} />
                      )}
                      {!playOnHover && (
                        <span className="play-overlay" aria-hidden="true">
                          <svg viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </span>
                      )}
                    </span>
                  </button>
                )}
                <h2>{item.title}</h2>
                {item.subtitle && <p>{item.subtitle}</p>}
              </div>
            );
          }

          return (
            <a
              key={item.id}
              className="film"
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className={stillClass}>
                {item.thumbUrl ? (
                  <img src={item.thumbUrl} alt="" loading="lazy" />
                ) : (
                  <i className={item.thumbClass || 't4'} />
                )}
              </span>
              <h2>{item.title}</h2>
              {item.subtitle && <p>{item.subtitle}</p>}
            </a>
          );
        })}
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
    </>
  );
}
