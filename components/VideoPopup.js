'use client';

import { useState } from 'react';

export default function VideoPopup({ items = [] }) {
  const [playingId, setPlayingId] = useState(null);

  return (
    <div className="grid">
      {items.map((item) => {
        const isPlaying = item.ytId && playingId === item.id;

        if (item.ytId) {
          return (
            <div key={item.id} className="film">
              {isPlaying ? (
                <span className="still">
                  <iframe
                    src={`https://www.youtube.com/embed/${item.ytId}?autoplay=1&rel=0&modestbranding=1&fs=1`}
                    title={item.title}
                    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                    allowFullScreen
                  />
                </span>
              ) : (
                <button
                  type="button"
                  className="film-btn"
                  aria-label={`Play ${item.title}`}
                  onClick={() => setPlayingId(item.id)}
                >
                  <span className="still">
                    {item.thumbUrl ? (
                      <img src={item.thumbUrl} alt="" loading="lazy" />
                    ) : (
                      <i className={item.thumbClass || 't4'} />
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
            <span className="still">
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
