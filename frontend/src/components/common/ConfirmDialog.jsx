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

      {dialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="animate-backdrop-in fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
            onClick={() => closeWith(dialog.mode === 'prompt' ? null : false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            className="animate-modal-in relative w-full max-w-md overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => closeWith(dialog.mode === 'prompt' ? null : false)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-canvas hover:text-ink"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  dialog.tone === 'danger'
                    ? 'bg-rose-tint text-rose-deep'
                    : 'bg-canvas text-ink'
                }`}
              >
                {dialog.tone === 'danger' ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <HelpCircle className="h-5 w-5 text-rose-brand" />
                )}
              </div>

              <div className="min-w-0 flex-1 pr-6">
                <h3 className="font-serif text-lg font-semibold text-ink">{dialog.title}</h3>
                {dialog.message && (
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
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
                  className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm text-ink outline-none focus:border-rose-brand"
                />
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => closeWith(dialog.mode === 'prompt' ? null : false)}
                className="min-h-[42px] rounded-full border border-line bg-canvas px-5 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-rose-brand"
              >
                {dialog.cancelText}
              </button>
              <button
                type="button"
                onClick={() =>
                  closeWith(dialog.mode === 'prompt' ? inputValue : true)
                }
                className={`min-h-[42px] rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition ${
                  dialog.tone === 'danger'
                    ? 'bg-rose-deep hover:bg-rose-brand'
                    : 'bg-ink hover:bg-rose-brand'
                }`}
              >
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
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
