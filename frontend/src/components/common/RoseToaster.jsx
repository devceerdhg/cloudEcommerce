import { Toaster, ToastBar, toast } from 'react-hot-toast';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';

const TOAST_STYLE_CONFIG = {
  'dark-pill': {
    background: '#1F171A',
    color: '#FAF7F5',
    borderRadius: '9999px',
    border: '1px solid rgba(255,255,255,0.08)',
    boxShadow: '0 12px 30px -10px rgba(31,23,26,0.42)',
    padding: '10px 16px',
    fontSize: '13px',
    fontWeight: '500',
  },
  'ivory-card': {
    background: '#FFFFFF',
    color: '#1F171A',
    borderRadius: '14px',
    border: '1px solid #E6DCDF',
    boxShadow: '0 14px 34px -12px rgba(31,23,26,0.16)',
    padding: '12px 16px',
    fontSize: '13px',
    fontWeight: '600',
  },
  'glass-blur': {
    background: 'rgba(255, 255, 255, 0.86)',
    color: '#1F171A',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    borderRadius: '9999px',
    border: '1px solid rgba(194, 89, 114, 0.25)',
    boxShadow: '0 12px 32px -12px rgba(31,23,26,0.18)',
    padding: '10px 16px',
    fontSize: '13px',
    fontWeight: '600',
  },
  'rose-gradient': {
    background: 'linear-gradient(135deg, #1F171A 0%, #6D2E46 65%, #A44259 100%)',
    color: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.16)',
    boxShadow: '0 16px 36px -12px rgba(164,66,89,0.45)',
    padding: '12px 18px',
    fontSize: '13px',
    fontWeight: '600',
  },
};

export function RoseToaster() {
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const roseCfg = useAdminMockStore((s) => s.siteThemeConfig?.default) || {};

  const isRose = activeTheme === 'default';
  const styleKey = isRose ? roseCfg.toastStyle || 'dark-pill' : 'dark-pill';
  const position = isRose ? roseCfg.toastPosition || 'top-right' : 'top-right';
  const duration = isRose ? Math.max(1500, Math.min(8000, Number(roseCfg.toastDurationMs) || 3000)) : 3000;
  const showClose = isRose ? Boolean(roseCfg.toastShowClose) : false;

  const baseStyle = TOAST_STYLE_CONFIG[styleKey] || TOAST_STYLE_CONFIG['dark-pill'];
  const isLightBg = styleKey === 'ivory-card' || styleKey === 'glass-blur';

  return (
    <Toaster
      position={position}
      gutter={10}
      toastOptions={{
        duration,
        style: baseStyle,
      }}
    >
      {(t) => {
        const accentColor =
          t.type === 'error'
            ? '#E11D48'
            : t.type === 'success'
              ? '#10B981'
              : '#C25972';

        const cardBorderLeft =
          styleKey === 'ivory-card' ? { borderLeft: `4px solid ${accentColor}` } : {};

        return (
          <ToastBar
            toast={t}
            style={{
              ...t.style,
              ...baseStyle,
              ...cardBorderLeft,
              gap: '8px',
              maxWidth: '380px',
            }}
          >
            {({ message }) => (
              <div className="flex w-full items-center gap-2.5">
                {t.type === 'success' ? (
                  <CheckCircle2
                    className="h-4.5 w-4.5 shrink-0"
                    style={{ color: styleKey === 'rose-gradient' ? '#F9EEF1' : '#10B981' }}
                  />
                ) : t.type === 'error' ? (
                  <AlertCircle
                    className="h-4.5 w-4.5 shrink-0"
                    style={{ color: styleKey === 'rose-gradient' ? '#FECDD3' : '#F43F5E' }}
                  />
                ) : (
                  <Info
                    className="h-4.5 w-4.5 shrink-0"
                    style={{ color: styleKey === 'rose-gradient' ? '#F9EEF1' : '#C25972' }}
                  />
                )}
                <div className="min-w-0 flex-1 leading-snug">{message}</div>
                {showClose && (
                  <button
                    type="button"
                    onClick={() => toast.dismiss(t.id)}
                    aria-label="Dismiss notification"
                    className={`ml-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition ${
                      isLightBg
                        ? 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                        : 'text-white/60 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </ToastBar>
        );
      }}
    </Toaster>
  );
}
