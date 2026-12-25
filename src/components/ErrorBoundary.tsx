import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error) {
        message = parsed.error;
      }
    } catch {
      // Keep raw message
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CampusConnect ErrorBoundary:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-[20px] p-8 shadow-sm text-center flex flex-col items-center gap-4">
            <span className="w-12 h-12 rounded-full bg-light-error-container text-light-on-error-container inline-flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </span>
            <h1 className="font-headline text-[22px] font-bold text-light-primary">
              Something went wrong
            </h1>
            <p className="font-body text-[14px] text-light-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reload CampusConnect
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
