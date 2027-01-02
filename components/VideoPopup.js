'use client';

import { useEffect, useState } from 'react';
import PlyrYouTube from '@/components/PlyrYouTube';

export default function VideoPopup({
  items = [],
  usePlyr = false,
  playOnHover = false,
  columns = 3,
  aspect = '16/9',
}) {
  const [playingId, setPlayingId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    if (!playOnHover) return;
    function onFullscreenChange() {
      if (!document.fullscreenElement) {
        setHoveredId(null);
      }
    }
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [playOnHover]);

  const containerClass = columns === 2 ? 'grid grid-2' : 'grid';
  const stillClass = aspect === '4/3' ? 'still still-4x3' : 'still';

  return (
    <div className={containerClass}>
      {items.map((item) => {
        const isMp4 = item.videoType === 'mp4' && Boolean(item.videoUrl);
        const isYt = Boolean(item.ytId);
        const isPlayable = isMp4 || isYt;

        const isHovered = playOnHover && hoveredId === item.id;
        const isClickPlaying = !playOnHover && playingId === item.id;
        const showPlayer = isPlayable && (isHovered || isClickPlaying);

        if (isPlayable) {
          return (
            <div
              key={item.id}
              className="film"
              onMouseEnter={() => {
                if (playOnHover) setHoveredId(item.id);
              }}
              onMouseLeave={() => {
                if (playOnHover && !document.fullscreenElement) {
                  setHoveredId((prev) => (prev === item.id ? null : prev));
                }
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
                      playing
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
  );
}
