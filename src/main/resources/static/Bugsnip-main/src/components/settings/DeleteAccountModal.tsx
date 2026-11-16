import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { ApiError } from '../../lib/api';
import { setAnonymousState } from '../../lib/auth';
import { broadcastLogout } from '../../lib/authSync';
import { deleteMyAccount } from '../../lib/settings';

interface DeleteAccountModalProps {
  isOpen: boolean;
  userEmail: string;
  onClose: () => void;
}

export default function DeleteAccountModal({
  isOpen,
  userEmail,
  onClose,
}: DeleteAccountModalProps) {
  const [confirmationInput, setConfirmationInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const normalizedUserEmail = userEmail.trim().toLowerCase();
  const isMatch = confirmationInput.trim().toLowerCase() === normalizedUserEmail;

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setConfirmationInput('');
      setErrorMessage(null);
      setIsDeleting(false);
      // Auto-focus input after render
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Handle ESC key and focus trapping
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMatch || isDeleting) return;

    setIsDeleting(true);
    setErrorMessage(null);

    try {
      await deleteMyAccount({
        confirmationEmail: confirmationInput.trim(),
      });

      // Clear local auth state & notify other tabs
      setAnonymousState();
      broadcastLogout();

      // Redirect to homepage with notification parameter
      window.location.replace('/?account_deleted=1');
    } catch (err) {
      setIsDeleting(false);
      if (err instanceof ApiError) {
        if (err.status === 401 || err.status === 403) {
          window.location.replace(`/login?next=${encodeURIComponent('/settings')}`);
          return;
        }
        const backendError = err.data?.errors?.confirmationEmail || err.message;
        setErrorMessage(backendError || 'Unable to delete account. Please try again.');
      } else {
        setErrorMessage('Unable to connect to the server. Please try again.');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px] animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div
        ref={modalRef}
        className="w-full max-w-[500px] rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] shadow-2xl p-6 space-y-6"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[8px] bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 text-[var(--color-error)] flex items-center justify-center shrink-0">
              <AlertTriangle size={18} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2
                id="delete-modal-title"
                className="text-lg font-semibold text-[var(--color-text)] leading-tight"
              >
                Delete account permanently
              </h2>
              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                This action is irreversible and permanent.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Close modal"
            className="text-[var(--color-text-subtle-aa)] hover:text-[var(--color-text)] transition-colors p-1 rounded-[6px] hover:bg-[var(--color-surface-raised)] cursor-pointer disabled:opacity-50"
          >
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* Warning copy */}
        <div className="rounded-[8px] bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-3.5 space-y-1.5 text-xs text-[var(--color-text-muted)] leading-relaxed">
          <p className="text-[var(--color-text)] font-medium">
            You are about to permanently delete your account.
          </p>
          <ul className="list-disc pl-4 space-y-1 text-[var(--color-text-muted)]">
            <li>Your profile details and editor preferences will be deleted immediately.</li>
            <li>All problem submissions and test run histories will be erased.</li>
            <li>Active login sessions across all devices will be invalidated.</li>
          </ul>
        </div>

        {/* Confirmation Form */}
        <form onSubmit={handleDelete} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="delete-confirm-email"
              className="block text-xs font-medium text-[var(--color-text)]"
            >
              To confirm, type your email:{' '}
              <span className="font-mono text-[var(--color-text)] select-all font-semibold">
                {userEmail}
              </span>
            </label>
            <input
              ref={inputRef}
              id="delete-confirm-email"
              type="text"
              autoComplete="off"
              disabled={isDeleting}
              value={confirmationInput}
              onChange={(e) => setConfirmationInput(e.target.value)}
              placeholder={userEmail}
              className="w-full h-10 px-3 rounded-[6px] bg-[var(--color-surface-raised)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-subtle-aa)] transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-error)]"
            />
          </div>

          {errorMessage && (
            <div
              className="p-3 rounded-[6px] bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 text-xs text-[var(--color-error)]"
              role="alert"
            >
              {errorMessage}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="h-9 px-4 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isMatch || isDeleting}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-[6px] bg-[var(--color-error)] text-[var(--color-text-inverted)] hover:opacity-90 transition-opacity text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-error)]"
            >
              {isDeleting ? (
                <>
                  <Loader2 size={13} strokeWidth={2} className="animate-spin" aria-hidden="true" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Permanently delete account</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
