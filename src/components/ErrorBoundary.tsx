import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected display error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('FundLens UI error:', error);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F6F2] p-6 text-[#142636]">
          <div className="w-full max-w-md rounded-2xl border border-[#E6E2DA] bg-white p-7 text-center shadow-sm">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDECE9] text-[#B83227]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-[19px] font-bold">Something went wrong</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#5C6D7C]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0D665F]"
            >
              <RotateCcw className="h-4 w-4" />
              Reload FundLens
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
