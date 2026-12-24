import React from 'react';
import { BlushBloomMark } from './BotanicalVisuals';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application Error:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while rendering Blush & Bloom.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Your session does not have permission to perform this action.';
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FFF8F3] dark:bg-[#1B1317] text-[#45343A] dark:text-[#F7ECEE] px-6">
          <div className="max-w-md w-full text-center space-y-5 p-8 rounded-3xl bg-white dark:bg-[#261C21] shadow-[0_12px_40px_-16px_rgba(69,52,58,0.12)]">
            <div className="flex justify-center text-[#C98294]">
              <BlushBloomMark className="w-16 h-16" />
            </div>
            <h1 className="font-display text-3xl font-semibold">We paused for a moment</h1>
            <p className="text-sm leading-relaxed text-[#45343A]/75 dark:text-[#F7ECEE]/75">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
