import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  nodeId?: string;
  nodeType?: string;
  fallbackTitle?: string;
  isTurnLevel?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Robust React Error Boundary for the AI Tutor Lesson Player.
 * Catches rendering errors at both:
 * 1. Individual Turn Level (so a single bad node doesn't crash the entire lesson player)
 * 2. Player Level (whole screen fallback with retry option)
 */
export class LessonErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const { nodeId, nodeType } = this.props;
    // Log only node metadata for debugging (no sensitive lesson content)
    console.error(
      `[LessonErrorBoundary] Caught rendering error in ${
        nodeId ? `node "${nodeId}" (${nodeType || 'unknown'})` : 'LessonPlayer'
      }:`,
      error.message,
      errorInfo.componentStack
    );
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      // Individual turn-level fallback
      if (this.props.isTurnLevel) {
        return (
          <div
            className="my-3 p-3.5 rounded-lg border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-xs text-[var(--color-text)] flex items-center justify-between gap-3 shadow-xs"
            role="alert"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-[var(--color-warning)] shrink-0" />
              <span>We encountered an issue displaying this lesson step.</span>
            </div>
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Retry</span>
            </button>
          </div>
        );
      }

      // Player-level full page fallback
      return (
        <div
          className="min-h-[400px] w-full flex items-center justify-center p-6"
          role="alert"
        >
          <div className="max-w-md w-full p-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center space-y-4 shadow-sm">
            <div className="w-10 h-10 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center mx-auto text-[var(--color-warning)]">
              <AlertTriangle size={20} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-[var(--color-text)]">
                {this.props.fallbackTitle || 'Unable to display lesson content'}
              </h3>
              <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                An unexpected display error occurred while rendering the interactive player.
              </p>
            </div>
            <div className="pt-2 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  if (typeof window !== 'undefined') window.location.reload();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] text-xs font-medium transition-colors cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Reload Lesson</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
