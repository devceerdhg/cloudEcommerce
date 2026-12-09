import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F5] px-6 text-center text-[#1F171A]">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C25972]">
            Unexpected Error
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold">Something went wrong</h1>
          <p className="mt-2 max-w-md text-sm text-[#6B5B61]">
            Please refresh the page to continue shopping.
          </p>
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            className="mt-6 rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
          >
            Reload Storefront
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
