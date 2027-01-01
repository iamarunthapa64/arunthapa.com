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
  playing = true,
}) {
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    let player = null;
    let cancelled = false;

    import('plyr').then(({ default: Plyr }) => {
      if (cancelled || !containerRef.current) return;
      player = new Plyr(containerRef.current, {
        autoplay: playingRef.current,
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

      playerRef.current = player;

      player.on('ready', () => {
        if (muted) {
          player.muted = true;
        }
        if (playingRef.current) {
          const p = player.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      });
    });

    return () => {
      cancelled = true;
      playerRef.current = null;
      if (player) {
        player.destroy();
      }
    };
  }, [ytId, videoUrl, muted, loop]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    if (playing) {
      const p = player.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else if (!document.fullscreenElement) {
      player.pause();
    }
  }, [playing]);

  if (videoUrl) {
    return (
      <video
        ref={containerRef}
        autoPlay={playing}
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
