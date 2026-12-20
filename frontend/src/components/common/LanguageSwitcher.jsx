import { Globe } from 'lucide-react';
import { useI18nStore } from '../../store/i18nStore';

export function LanguageSwitcher({ className = '' }) {
  const lang = useI18nStore((s) => s.lang);
  const toggleLang = useI18nStore((s) => s.toggleLang);

  return (
    <button
      type="button"
      onClick={toggleLang}
      title={lang === 'en' ? 'বাংলা ভাষায় পরিবর্তন করুন' : 'Switch to English'}
      aria-label="Switch language"
      className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-white px-2.5 text-[11px] font-bold text-ink transition hover:border-rose-brand hover:text-rose-brand ${className}`}
    >
      <Globe className="h-3.5 w-3.5" />
      <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
    </button>
  );
}
