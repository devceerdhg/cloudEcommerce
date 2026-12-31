import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const resolverRef = useRef(null);

  const closeWith = useCallback((result) => {
    setDialog(null);
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
  }, []);

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        mode: 'confirm',
        title: options.title || 'Are you sure?',
        message: options.message || '',
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        tone: options.tone || 'danger',
      });
    });
  }, []);

  const prompt = useCallback((options = {}) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setInputValue(options.defaultValue || '');
      setDialog({
        mode: 'prompt',
        title: options.title || 'Enter value',
        message: options.message || '',
        placeholder: options.placeholder || '',
        confirmText: options.confirmText || 'Continue',
        cancelText: options.cancelText || 'Cancel',
        tone: options.tone || 'primary',
      });
    });
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeWith(dialog.mode === 'prompt' ? null : false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, closeWith]);

  return (
    <ConfirmContext.Provider value={{ confirm, prompt }}>
      {children}

      {dialog && (() => {
        const isAdminRoute =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
        const adminShell =
          isAdminRoute && typeof document !== 'undefined'
            ? document.querySelector('.admin-shell')
            : null;
        const adminMode = adminShell?.getAttribute('data-admin-mode') || (isAdminRoute ? 'light' : '');
        const isDarkAdmin = isAdminRoute && adminMode === 'dark';

        return (
          <div
            data-admin-mode={adminMode || undefined}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <div
              className="animate-backdrop-in fixed inset-0 bg-ink/45 lg:backdrop-blur-[2px]"
              onClick={() => closeWith(dialog.mode === 'prompt' ? null : false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              className={`animate-modal-pop relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border p-5 shadow-2xl sm:p-6 ${
                isDarkAdmin
                  ? 'border-white/10 bg-[#182030] text-slate-100'
                  : 'border-line bg-white text-ink'
              }`}
            >
              <button
                type="button"
                onClick={() => closeWith(dialog.mode === 'prompt' ? null : false)}
                className={`absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full transition ${
                  isDarkAdmin
                    ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                    : 'text-ink-muted hover:bg-canvas hover:text-ink'
                }`}
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-start gap-3.5">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    dialog.tone === 'danger'
                      ? isDarkAdmin
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-rose-tint text-rose-deep'
                      : isDarkAdmin
                        ? 'bg-indigo-500/15 text-indigo-300'
                        : 'bg-canvas text-ink'
                  }`}
                >
                  {dialog.tone === 'danger' ? (
                    <AlertTriangle className="h-5 w-5" />
                  ) : (
                    <HelpCircle className={`h-5 w-5 ${isDarkAdmin ? 'text-indigo-300' : 'text-rose-brand'}`} />
                  )}
                </div>

                <div className="min-w-0 flex-1 pr-7">
                  <h3
                    className={`text-lg font-semibold ${
                      isAdminRoute ? 'font-sans' : 'font-serif'
                    } ${isDarkAdmin ? 'text-slate-100' : 'text-ink'}`}
                  >
                    {dialog.title}
                  </h3>
                  {dialog.message && (
                    <p
                      className={`mt-1.5 text-sm leading-relaxed ${
                        isDarkAdmin ? 'text-slate-300' : 'text-ink-muted'
                      }`}
                    >
                      {dialog.message}
                    </p>
                  )}
                </div>
              </div>

              {dialog.mode === 'prompt' && (
                <div className="mt-4">
                  <input
                    type="text"
                    autoFocus
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        closeWith(inputValue);
                      }
                    }}
                    placeholder={dialog.placeholder}
                    className={`min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${
                      isDarkAdmin
                        ? 'border-white/15 bg-slate-900/70 text-slate-100 placeholder:text-slate-400 focus:border-indigo-400'
                        : 'border-line bg-canvas text-ink focus:border-rose-brand'
                    }`}
                  />
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => closeWith(dialog.mode === 'prompt' ? null : false)}
                  className={`min-h-[42px] w-full rounded-full border px-5 py-2 text-xs font-semibold uppercase tracking-wider transition sm:w-auto ${
                    isDarkAdmin
                      ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                      : 'border-line bg-canvas text-ink hover:border-rose-brand'
                  }`}
                >
                  {dialog.cancelText}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    closeWith(dialog.mode === 'prompt' ? inputValue : true)
                  }
                  className={`min-h-[42px] w-full rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition sm:w-auto ${
                    dialog.tone === 'danger'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : isDarkAdmin
                        ? 'bg-indigo-600 hover:bg-indigo-500'
                        : 'bg-ink hover:bg-rose-brand'
                  }`}
                >
                  {dialog.confirmText}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within ConfirmProvider');
  }
  return ctx;
}
