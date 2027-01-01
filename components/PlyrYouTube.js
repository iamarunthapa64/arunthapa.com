'use client';

import { useEffect, useRef } from 'react';
import 'plyr/dist/plyr.css';

export default function PlyrYouTube({ ytId, videoUrl, poster, title }) {
  const containerRef = useRef(null);

  useEffect(() => {
    let player = null;
    let cancelled = false;

    import('plyr').then(({ default: Plyr }) => {
      if (cancelled || !containerRef.current) return;
      player = new Plyr(containerRef.current, {
        autoplay: true,
        controls: [
          'play-large',
          'play',
          'progress',
          'current-time',
          'mute',
          'volume',
          'fullscreen',
        ],
        youtube: {
          noCookie: true,
          rel: 0,
          modestbranding: 1,
        },
      });
    });

    return () => {
      cancelled = true;
      if (player) {
        player.destroy();
      }
    };
  }, [ytId, videoUrl]);

  if (videoUrl) {
    return (
      <video
        ref={containerRef}
        playsInline
        controls
        poster={poster || undefined}
        aria-label={title}
      >
        <source src={videoUrl} type="video/mp4" />
      </video>
    );
  }

  return (
    <div
      ref={containerRef}
      data-plyr-provider="youtube"
      data-plyr-embed-id={ytId}
      aria-label={title}
    />
  );
}
