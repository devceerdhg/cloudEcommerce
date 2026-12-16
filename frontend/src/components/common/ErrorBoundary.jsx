import { Component } from 'react';
import { isChunkLoadError, triggerSafeChunkReload } from '../../utils/lazyWithRetry';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
    if (isChunkLoadError(error)) {
      triggerSafeChunkReload();
    }
  }

  render() {
    if (this.state.hasError) {
      const isAdmin =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
      const chunkErr = isChunkLoadError(this.state.error);
      const errMsg = this.state.error?.message || String(this.state.error || '');

      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F5] px-6 text-center text-[#1F171A]">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C25972]">
            {chunkErr ? 'Update Available' : 'Unexpected Error'}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold">
            {chunkErr ? 'New version deployed' : 'Something went wrong'}
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#6B5B61]">
            {chunkErr
              ? 'A newer version of the app is live. Please reload the page to load the latest files.'
              : isAdmin
                ? 'Please reload the page to continue working in the Admin Console.'
                : 'Please refresh the page to continue shopping.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#C25972]"
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={() => window.location.assign(isAdmin ? '/admin/dashboard' : '/')}
              className="rounded-full border border-[#E6DCDF] bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#1F171A] transition hover:border-[#C25972]"
            >
              {isAdmin ? 'Admin Dashboard' : 'Go to Home'}
            </button>
          </div>
          {errMsg && (
            <details className="mt-6 max-w-lg text-left text-xs text-[#6B5B61]">
              <summary className="cursor-pointer text-center opacity-75 hover:opacity-100">
                Technical details
              </summary>
              <pre className="mt-2 overflow-auto rounded-xl border border-[#E6DCDF] bg-white p-3 text-[11px] text-rose-700">
                {errMsg}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
