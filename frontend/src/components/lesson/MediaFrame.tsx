import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, ZoomIn, ImageOff } from 'lucide-react';
import type { Media } from '../../types/lesson';
import { MediaLightbox } from './MediaLightbox';

interface MediaFrameProps {
  media: Media;
  className?: string;
  pauseAllAnimations?: boolean;
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  media,
  className = '',
  pauseAllAnimations = false,
}) => {
  const {
    type = 'image',
    src,
    alt,
    caption,
    width,
    height,
    poster,
    zoomable = true,
  } = media;

  const [hasError, setHasError] = useState<boolean>(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isManuallyPaused, setIsManuallyPaused] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Aspect ratio string (e.g. "1600 / 1000")
  const aspectRatio = width && height ? `${width} / ${height}` : '16 / 10';

  // Check prefers-reduced-motion
  const isReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // IntersectionObserver for video auto-pause when out of view
  useEffect(() => {
    if (type !== 'video' || !containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (!entry.isIntersecting) {
          if (videoRef.current && !videoRef.current.paused) {
            videoRef.current.pause();
          }
        } else {
          // If in view, resume only if not manually paused and not globally paused
          if (!isManuallyPaused && !pauseAllAnimations && !isReducedMotion) {
            videoRef.current?.play().catch(() => {});
            setIsPlaying(true);
          }
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [type, isManuallyPaused, pauseAllAnimations, isReducedMotion]);

  // Video play/pause effect based on global pauseAllAnimations
  useEffect(() => {
    if (type !== 'video' || !videoRef.current) return;

    if (pauseAllAnimations || isReducedMotion) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else if (!isManuallyPaused) {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [type, pauseAllAnimations, isReducedMotion, isManuallyPaused]);

  const toggleVideoPlay = () => {
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
      setIsManuallyPaused(true);
    } else {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
      setIsManuallyPaused(false);
    }
  };

  const restartVideo = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = 0;
    if (!pauseAllAnimations && !isReducedMotion) {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
      setIsManuallyPaused(false);
    }
  };

  const handleError = () => {
    if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
      console.warn(`[MediaFrame] Asset failed to load at "${src}". Displaying placeholder frame.`);
    }
    setHasError(true);
  };

  return (
    <figure className={`flex flex-col w-full my-2 ${className}`}>
      <div
        ref={containerRef}
        style={{ aspectRatio }}
        className="relative w-full overflow-hidden rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center transition-all"
      >
        {hasError ? (
          /* Neutral dashed placeholder frame for missing or 404 asset */
          <div
            className="w-full h-full p-6 flex flex-col items-center justify-center text-center border-2 border-dashed border-[var(--color-border-strong)] rounded-[12px] bg-[var(--color-surface-raised)]/40"
            role="img"
            aria-label={`Placeholder for: ${alt}`}
          >
            <ImageOff size={28} className="text-[var(--color-text-subtle)] mb-2" strokeWidth={1.5} />
            <p className="text-xs font-mono text-[var(--color-text-muted)] max-w-sm line-clamp-3">
              {alt}
            </p>
            <span className="mt-2 text-[10px] font-mono text-[var(--color-text-subtle)]">
              Asset placeholder ({width}×{height})
            </span>
          </div>
        ) : type === 'image' ? (
          /* Image rendering */
          zoomable ? (
            <button
              ref={triggerButtonRef}
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              aria-label={`Zoom image: ${alt}`}
              className="relative w-full h-full block group focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-zoom-in"
            >
              <img
                src={src}
                alt={alt}
                width={width}
                height={height}
                loading="lazy"
                decoding="async"
                onError={handleError}
                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.01]"
              />
              <div
                className="absolute bottom-2 right-2 p-1.5 rounded-full bg-[var(--color-surface)]/80 border border-[var(--color-border)] text-[var(--color-text-muted)] opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity"
                aria-hidden="true"
              >
                <ZoomIn size={14} strokeWidth={1.75} />
              </div>
            </button>
          ) : (
            <img
              src={src}
              alt={alt}
              width={width}
              height={height}
              loading="lazy"
              decoding="async"
              onError={handleError}
              className="w-full h-full object-cover"
            />
          )
        ) : (
          /* Video rendering */
          <div className="relative w-full h-full">
            <video
              ref={videoRef}
              src={src}
              poster={poster}
              muted
              playsInline
              loop
              preload="metadata"
              onError={handleError}
              aria-label={alt}
              className="w-full h-full object-cover"
            />
            {/* Video Controls Overlay */}
            <div className="absolute bottom-2 right-2 flex items-center gap-1.5 p-1 rounded-[var(--radius-control)] bg-[var(--color-surface)]/90 border border-[var(--color-border)] backdrop-blur-xs">
              <button
                type="button"
                onClick={toggleVideoPlay}
                aria-pressed={!isPlaying}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                className="p-1.5 rounded hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
              >
                {isPlaying ? <Pause size={14} strokeWidth={1.75} /> : <Play size={14} strokeWidth={1.75} />}
              </button>
              <button
                type="button"
                onClick={restartVideo}
                aria-label="Restart video"
                className="p-1.5 rounded hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
              >
                <RotateCcw size={14} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}
      </div>

      {caption && (
        <figcaption className="mt-2 text-xs font-mono text-[var(--color-text-muted)] px-1">
          {caption}
        </figcaption>
      )}

      {/* Lightbox Modal */}
      {zoomable && !hasError && (
        <MediaLightbox
          isOpen={isLightboxOpen}
          src={src}
          alt={alt}
          caption={caption}
          triggerRef={triggerButtonRef}
          onClose={() => setIsLightboxOpen(false)}
        />
      )}
    </figure>
  );
};
