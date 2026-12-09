/**
 * React error boundary catching runtime failures around lazy-loaded tabs and dialogs.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  fallbackMessage: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches rendering errors inside lazy-loaded routes and renders a safe translated fallback.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary]', error.name, info.componentStack ? 'captured' : '');
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-2xl border border-deduction bg-deduction-bg p-5 text-base font-semibold text-deduction"
        >
          {this.props.fallbackMessage}
        </div>
      );
    }
    return this.props.children;
  }
}
