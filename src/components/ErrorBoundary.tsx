import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully via UI fallback
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-md rounded-3xl border border-[#DCE2DF] bg-white p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-[#17211F]">
            Something bumped off course
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5954]">
            Your answers are saved in your browser. Reload or reset cleanly to
            continue.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onReset();
            }}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57]"
          >
            Return to Second Compass
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
