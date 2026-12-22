"use client";

import { useEffect, useRef, useState } from "react";

type Props = { src: string; poster: string; width: number; height: number; label: string; className?: string };

/** A silent looping screen recording. Plays only while on screen, never under reduced motion, and can always be paused. */
export default function Clip({ src, poster, width, height, label, className = "" }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const paused = useRef(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    paused.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !paused.current) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.35 },
    );
    watch.observe(video);
    return () => watch.disconnect();
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    paused.current = !video.paused;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <div className={`shot relative ${className}`}>
      <video
        ref={ref}
        src={src}
        poster={poster}
        width={width}
        height={height}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="block h-auto w-full"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause the recording" : "Play the recording"}
        className="absolute bottom-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full bg-[var(--bg)]/85 text-[var(--text)] border border-[var(--line-strong)] outline-offset-2"
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
          {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 2.8v10.4L13 8z" />}
        </svg>
      </button>
    </div>
  );
}
