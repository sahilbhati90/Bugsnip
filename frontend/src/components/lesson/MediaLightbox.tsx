import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface MediaLightboxProps {
  isOpen: boolean;
  src: string;
  alt: string;
  caption?: string;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({
  isOpen,
  src,
  alt,
  caption,
  triggerRef,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Focus close button on open
    const prevActiveElement = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      // Focus trap
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];

          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      // Restore focus to trigger element
      if (triggerRef?.current) {
        triggerRef.current.focus();
      } else if (prevActiveElement && prevActiveElement.focus) {
        prevActiveElement.focus();
      }
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || 'Image zoom'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="relative max-w-[95vw] max-h-[90vh] flex flex-col items-center justify-center"
      >
        {/* Close Button */}
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close image lightbox"
          className="absolute -top-10 right-0 sm:-right-10 p-2 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
        >
          <X size={20} strokeWidth={2} aria-hidden="true" />
        </button>

        {/* Zoomed Image */}
        <img
          src={src}
          alt={alt}
          className="max-w-[95vw] max-h-[80vh] object-contain rounded-[12px] border border-[var(--color-border)] shadow-2xl"
        />

        {caption && (
          <p className="mt-3 text-xs sm:text-sm font-mono text-[var(--color-text-muted)] text-center max-w-xl">
            {caption}
          </p>
        )}
      </div>
    </div>
  );
};
