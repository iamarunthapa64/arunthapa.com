'use client';

import { useEffect, useRef } from 'react';
import 'plyr/dist/plyr.css';

export default function PlyrYouTube({
  ytId,
  videoUrl,
  poster,
  title,
  muted = false,
  loop = false,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    let player = null;
    let cancelled = false;

    import('plyr').then(({ default: Plyr }) => {
      if (cancelled || !containerRef.current) return;
      player = new Plyr(containerRef.current, {
        autoplay: true,
        muted,
        loop: { active: loop },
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

      if (muted) {
        player.on('ready', () => {
          player.muted = true;
          const p = player.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        });
      }
    });

    return () => {
      cancelled = true;
      if (player) {
        player.destroy();
      }
    };
  }, [ytId, videoUrl, muted, loop]);

  if (videoUrl) {
    return (
      <video
        ref={containerRef}
        autoPlay
        muted={muted}
        loop={loop}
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
