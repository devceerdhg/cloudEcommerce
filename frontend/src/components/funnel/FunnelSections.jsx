import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BatteryCharging,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coffee,
  Crown,
  Droplets,
  Flame,
  Gift,
  Heart,
  Layers,
  Leaf,
  Mic,
  Moon,
  Package,
  Phone,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Smile,
  Sparkles,
  Star,
  Sun,
  Tag,
  Truck,
  X,
  Zap,
} from 'lucide-react';

const ICON_MAP = {
  shield: ShieldCheck,
  leaf: Leaf,
  truck: Truck,
  sparkles: Sparkles,
  flame: Flame,
  heart: Heart,
  package: Package,
  zap: Zap,
  check: CheckCircle2,
  award: Award,
  sun: Sun,
  clock: Clock,
  gift: Gift,
  crown: Crown,
  coffee: Coffee,
  battery: BatteryCharging,
  mic: Mic,
  phone: Phone,
  refresh: RefreshCw,
  layers: Layers,
  droplet: Droplets,
  moon: Moon,
  book: BookOpen,
  smile: Smile,
  tag: Tag,
};

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/* ══════════════════════════════ 1. ANNOUNCEMENT ══════════════════════════════ */
export function FunnelAnnouncement({ engine, palette, announcement, countdown }) {
  const clockString = countdown
    ? `${countdown.days > 0 ? `${countdown.days}d ` : ''}${String(countdown.hours).padStart(2, '0')}h:${String(countdown.mins).padStart(2, '0')}m:${String(countdown.secs).padStart(2, '0')}s`
    : '';

  if (engine === 'bento-modern-saas') {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-4">
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-sm"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.primaryColor }} />
            {announcement.text}
          </span>
          {announcement.showCountdown && clockString && (
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-white"
              style={{ backgroundColor: palette.primaryColor }}
            >
              {clockString}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (engine === 'maison-editorial-magazine') {
    return (
      <div
        className="border-b px-4 py-2 text-center text-[11px] font-medium uppercase tracking-[0.22em]"
        style={{ borderColor: palette.borderColor, color: palette.mutedText }}
      >
        <span>{announcement.text}</span>
        {announcement.showCountdown && clockString && (
          <span className="ml-3 font-mono font-bold" style={{ color: palette.primaryColor }}>
            [{clockString}]
          </span>
        )}
      </div>
    );
  }

  if (engine === 'obsidian-cyber-tech') {
    return (
      <div
        className="border-b px-4 py-2.5 text-center font-mono text-xs"
        style={{ backgroundColor: '#05080F', borderColor: palette.accentColor }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-3">
          <span style={{ color: palette.accentColor }}>{announcement.text}</span>
          {announcement.showCountdown && countdown && (
            <span
              className="rounded border px-2 py-0.5 text-[11px] font-bold text-white"
              style={{ borderColor: palette.accentColor }}
            >
              EXPIRES {clockString}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (engine === 'cartflows-vsl-longform') {
    return (
      <div
        className="px-4 py-3 text-center text-xs font-extrabold text-white sm:text-sm"
        style={{ backgroundColor: palette.primaryColor }}
      >
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-3">
          <span className="uppercase tracking-wide">{announcement.text}</span>
          {announcement.showCountdown && countdown && (
            <div className="flex items-center gap-1 font-mono text-xs">
              {[countdown.hours, countdown.mins, countdown.secs].map((v, i) => (
                <span key={i} className="rounded bg-black/40 px-2 py-0.5 font-extrabold">
                  {String(v).padStart(2, '0')}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`px-4 py-2.5 text-center text-xs font-semibold text-white sm:text-sm ${
        engine === 'royal-heritage-crest' ? 'border-b-2' : ''
      }`}
      style={{
        backgroundColor: palette.primaryColor,
        borderColor: engine === 'royal-heritage-crest' ? palette.accentColor : 'transparent',
      }}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span>{announcement.text}</span>
        {announcement.showCountdown && clockString && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-0.5 text-[11px] font-bold tracking-wide">
            <Clock className="h-3 w-3" />
            <span>{announcement.countdownLabel || 'Ends In'}:</span>
            <span className="font-mono">{clockString}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════ 2. HERO ══════════════════════════════ */
function HeroPriceStrip({ hero, palette, centered = false }) {
  if (!hero.priceLabel) return null;
  return (
    <div className={`mt-4 flex flex-wrap items-baseline gap-3 ${centered ? 'justify-center' : ''}`}>
      <span className="text-2xl font-extrabold sm:text-3xl" style={{ color: palette.primaryColor }}>
        {hero.priceLabel}
      </span>
      {hero.originalPriceLabel && (
        <span className="text-base line-through" style={{ color: palette.mutedText }}>
          {hero.originalPriceLabel}
        </span>
      )}
    </div>
  );
}

function HeroTrustPills({ hero, palette, centered = false }) {
  if (!hero.trustPills?.length) return null;
  return (
    <div className={`mt-5 flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
      {hero.trustPills.map((pill, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
          style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: palette.primaryColor }} />
          {pill}
        </span>
      ))}
    </div>
  );
}

function HeroMediaFrame({ hero, heroImg, palette, embedVideoUrl, onOpenVideo, frameClass = 'rounded-3xl', imgClass = 'max-h-[480px]' }) {
  return (
    <div
      className={`group relative overflow-hidden border shadow-xl ${frameClass}`}
      style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
    >
      <img
        src={heroImg}
        alt={hero.headline}
        className={`w-full object-cover transition duration-500 group-hover:scale-[1.02] ${imgClass}`}
      />
      {embedVideoUrl && (
        <button
          type="button"
          onClick={onOpenVideo}
          className="absolute inset-0 flex items-center justify-center bg-black/30 text-white transition hover:bg-black/45"
        >
          <span className="flex items-center gap-2 rounded-full bg-black/75 px-5 py-2.5 text-sm font-bold backdrop-blur-sm">
            <PlayCircle className="h-5 w-5" /> Watch Demo
          </span>
        </button>
      )}
    </div>
  );
}

export function FunnelHero({
  engine,
  palette,
  hero,
  benefits,
  selectedPkgImg,
  embedVideoUrl,
  onOrderClick,
  onSecondaryClick,
  onOpenVideo,
}) {
  const heroImg = hero.heroImageUrl || selectedPkgImg;


  /* 1. CartFlows VSL Longform */
  if (engine === 'cartflows-vsl-longform') {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 text-center sm:py-14">
        {hero.badge && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-white"
            style={{ backgroundColor: palette.accentColor }}
          >
            <Zap className="h-3.5 w-3.5" /> {hero.badge}
          </span>
        )}
        <h1 className={`mt-4 text-3xl leading-tight sm:text-5xl ${palette.headingFontClass}`}>
          {hero.headline}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-lg" style={{ color: palette.mutedText }}>
          {hero.subheadline}
        </p>
        <div className="mx-auto mt-7 max-w-3xl">
          {embedVideoUrl ? (
            <div
              className="aspect-video w-full overflow-hidden rounded-2xl border-4 shadow-2xl"
              style={{ borderColor: palette.primaryColor }}
            >
              <iframe
                src={embedVideoUrl}
                title="VSL Video"
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <HeroMediaFrame hero={hero} heroImg={heroImg} palette={palette} embedVideoUrl={embedVideoUrl} onOpenVideo={onOpenVideo} frameClass="rounded-2xl border-4" imgClass="max-h-[420px]" />
          )}
        </div>
        <HeroPriceStrip hero={hero} palette={palette} centered />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onOrderClick}
            className={`inline-flex items-center gap-2 px-8 py-4 text-base font-extrabold text-white shadow-xl transition hover:brightness-110 ${palette.radiusClass}`}
            style={{ backgroundColor: palette.primaryColor }}
          >
            <ShoppingBag className="h-5 w-5" /> {hero.ctaText || 'Claim Offer Now'}
          </button>
        </div>
        <HeroTrustPills hero={hero} palette={palette} centered />
      </section>
    );
  }

  /* 2. Orchard Harvest Poster */
  if (engine === 'orchard-harvest-poster') {
    const statItems = (hero.trustPills || []).slice(0, 3);
    return (
      <section className="mx-auto max-w-6xl px-4 pt-6 pb-10">
        <div className="relative overflow-hidden rounded-[32px] border shadow-2xl" style={{ borderColor: palette.borderColor }}>
          <img src={heroImg} alt={hero.headline} className="h-[390px] w-full object-cover sm:h-[490px]" />
          <div
            className="absolute inset-0 flex items-end p-6 sm:p-10"
            style={{
              background: 'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(16,14,10,0.86) 100%)',
            }}
          >
            <div className="max-w-2xl pb-4 text-white">
              {hero.badge && (
                <span
                  className="inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-white"
                  style={{ backgroundColor: palette.accentColor }}
                >
                  {hero.badge}
                </span>
              )}
              <h1 className={`mt-3 text-2xl leading-tight sm:text-4xl ${palette.headingFontClass}`}>
                {hero.headline}
              </h1>
              <p className="mt-2 text-sm text-white/85 sm:text-base">{hero.subheadline}</p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOrderClick}
                  className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-110 ${palette.radiusClass}`}
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  <ShoppingBag className="h-4 w-4" /> {hero.ctaText}
                </button>
                {hero.priceLabel && (
                  <span className="text-2xl font-extrabold text-amber-300">{hero.priceLabel}</span>
                )}
              </div>
            </div>
          </div>
        </div>
        {statItems.length > 0 && (
          <div className="relative z-10 mx-4 -mt-7 grid gap-3 sm:mx-8 sm:grid-cols-3">
            {statItems.map((pill, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-bold shadow-md"
                style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                <span>{pill}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  /* 3. Organic Apothecary Arch + Purity Stamp */
  if (engine === 'organic-apothecary') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            {hero.badge && (
              <span
                className="inline-block border-b-2 pb-1 text-xs font-bold uppercase tracking-[0.2em]"
                style={{ borderColor: palette.primaryColor, color: palette.primaryColor }}
              >
                {hero.badge}
              </span>
            )}
            <h1 className={`mt-4 text-3xl leading-tight sm:text-5xl ${palette.headingFontClass}`}>
              {hero.headline}
            </h1>
            <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <HeroPriceStrip hero={hero} palette={palette} />
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOrderClick}
                className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 ${palette.radiusClass}`}
                style={{ backgroundColor: palette.primaryColor }}
              >
                <ShoppingBag className="h-4 w-4" /> {hero.ctaText}
              </button>
              {hero.secondaryCtaText && (
                <button
                  type="button"
                  onClick={onSecondaryClick}
                  className={`border px-5 py-3.5 text-sm font-semibold ${palette.radiusClass}`}
                  style={{ borderColor: palette.borderColor }}
                >
                  {hero.secondaryCtaText}
                </button>
              )}
            </div>
            <HeroTrustPills hero={hero} palette={palette} />
          </div>
          <div className="relative lg:col-span-6">
            <HeroMediaFrame hero={hero} heroImg={heroImg} palette={palette} embedVideoUrl={embedVideoUrl} onOpenVideo={onOpenVideo} frameClass="rounded-t-[180px] rounded-b-3xl" imgClass="h-[460px]" />
            <div
              className="absolute -bottom-4 -left-3 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-dashed text-center text-[10px] font-extrabold uppercase tracking-wider text-white shadow-xl sm:-left-6"
              style={{ backgroundColor: palette.primaryColor, borderColor: palette.surfaceColor }}
            >
              <Leaf className="h-5 w-5" />
              <span className="mt-1 leading-tight">100% Pure<br />Certified</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* 4. Obsidian Cyber Tech */
  if (engine === 'obsidian-cyber-tech') {
    return (
      <section className="relative overflow-hidden py-10 sm:py-16">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full opacity-25 blur-3xl"
          style={{ backgroundColor: palette.accentColor }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 lg:grid-cols-12">
          <div className="lg:col-span-6">
            {hero.badge && (
              <span
                className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest"
                style={{ borderColor: palette.accentColor, color: palette.accentColor }}
              >
                {hero.badge}
              </span>
            )}
            <h1 className={`mt-4 text-3xl leading-tight sm:text-5xl ${palette.headingFontClass}`}>
              {hero.headline}
            </h1>
            <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <HeroPriceStrip hero={hero} palette={palette} />
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOrderClick}
                className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 ${palette.radiusClass}`}
                style={{
                  backgroundColor: palette.primaryColor,
                  boxShadow: `0 10px 30px -10px ${palette.accentColor}`,
                }}
              >
                <Zap className="h-4 w-4" /> {hero.ctaText}
              </button>
            </div>
            <HeroTrustPills hero={hero} palette={palette} />
          </div>
          <div className="lg:col-span-6">
            <HeroMediaFrame hero={hero} heroImg={heroImg} palette={palette} embedVideoUrl={embedVideoUrl} onOpenVideo={onOpenVideo} frameClass="rounded-2xl" imgClass="max-h-[440px]" />
          </div>
        </div>
      </section>
    );
  }

  /* 5. Maison Editorial Magazine */
  if (engine === 'maison-editorial-magazine') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 lg:order-1">
            <HeroMediaFrame hero={hero} heroImg={heroImg} palette={palette} embedVideoUrl={embedVideoUrl} onOpenVideo={onOpenVideo} frameClass="rounded-2xl" imgClass="h-[440px] sm:h-[520px]" />
          </div>
          <div className="lg:col-span-5 lg:order-2">
            {hero.badge && (
              <p className="text-[11px] font-bold uppercase tracking-[0.25em]" style={{ color: palette.primaryColor }}>
                {hero.badge}
              </p>
            )}
            <h1 className="mt-3 font-serif text-3xl font-medium leading-tight sm:text-5xl">
              {hero.headline}
            </h1>
            <div className="my-4 h-px w-16" style={{ backgroundColor: palette.primaryColor }} />
            <p className="text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <HeroPriceStrip hero={hero} palette={palette} />
            <button
              type="button"
              onClick={onOrderClick}
              className={`mt-6 inline-flex w-full items-center justify-center gap-2 py-3.5 text-sm font-bold uppercase tracking-widest text-white transition hover:opacity-90 ${palette.radiusClass}`}
              style={{ backgroundColor: palette.primaryColor }}
            >
              {hero.ctaText} <ArrowRight className="h-4 w-4" />
            </button>
            <HeroTrustPills hero={hero} palette={palette} />
          </div>
        </div>
      </section>
    );
  }

  /* 6. Clinical Derma Lab */
  if (engine === 'clinical-derma-lab') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div
          className="rounded-3xl border p-6 sm:p-10"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              {hero.badge && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
                  style={{ backgroundColor: palette.softTint, color: palette.primaryColor }}
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> {hero.badge}
                </span>
              )}
              <h1 className={`mt-4 text-3xl leading-tight sm:text-4xl ${palette.headingFontClass}`}>
                {hero.headline}
              </h1>
              <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
                {hero.subheadline}
              </p>
              <HeroPriceStrip hero={hero} palette={palette} />
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onOrderClick}
                  className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-bold text-white shadow-md ${palette.radiusClass}`}
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  {hero.ctaText}
                </button>
              </div>
              <HeroTrustPills hero={hero} palette={palette} />
            </div>
            <div className="lg:col-span-6">
              <HeroMediaFrame hero={hero} heroImg={heroImg} palette={palette} embedVideoUrl={embedVideoUrl} onOpenVideo={onOpenVideo} frameClass="rounded-2xl" imgClass="max-h-[420px]" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* 7. Bento Modern SaaS */
  if (engine === 'bento-modern-saas') {
    const miniSpecs = (benefits?.items || []).slice(0, 2);
    return (
      <section className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <div className="grid gap-4 lg:grid-cols-12">
          <div
            className="flex flex-col justify-between rounded-3xl border p-6 sm:p-9 lg:col-span-7"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <div>
              {hero.badge && (
                <span
                  className="inline-block rounded-lg px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  {hero.badge}
                </span>
              )}
              <h1 className={`mt-4 text-3xl leading-tight sm:text-4xl ${palette.headingFontClass}`}>
                {hero.headline}
              </h1>
              <p className="mt-3 text-sm sm:text-base" style={{ color: palette.mutedText }}>
                {hero.subheadline}
              </p>
            </div>
            <div>
              <HeroPriceStrip hero={hero} palette={palette} />
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onOrderClick}
                  className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-bold text-white shadow-md ${palette.radiusClass}`}
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  <ShoppingBag className="h-4 w-4" /> {hero.ctaText}
                </button>
              </div>
              <HeroTrustPills hero={hero} palette={palette} />
            </div>
          </div>
          <div className="flex flex-col gap-4 lg:col-span-5">
            <HeroMediaFrame hero={hero} heroImg={heroImg} palette={palette} embedVideoUrl={embedVideoUrl} onOpenVideo={onOpenVideo} frameClass="rounded-3xl" imgClass="h-[290px] sm:h-[320px]" />
            <div className="grid grid-cols-2 gap-3">
              {miniSpecs.map((sp, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border p-4"
                  style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
                >
                  <p className="text-xs font-bold" style={{ color: palette.primaryColor }}>
                    {sp.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px]" style={{ color: palette.mutedText }}>
                    {sp.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* 8. Royal Heritage Crest */
  if (engine === 'royal-heritage-crest') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div
          className="rounded-[30px] border-2 p-2 shadow-xl"
          style={{ borderColor: palette.accentColor, backgroundColor: palette.surfaceColor }}
        >
          <div className="rounded-[24px] border p-6 sm:p-10" style={{ borderColor: palette.borderColor }}>
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                {hero.badge && (
                  <p
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em]"
                    style={{ color: palette.accentColor }}
                  >
                    <Crown className="h-4 w-4" /> {hero.badge}
                  </p>
                )}
                <h1 className="mt-3 font-serif text-3xl font-semibold leading-snug sm:text-5xl">
                  {hero.headline}
                </h1>
                <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
                  {hero.subheadline}
                </p>
                <HeroPriceStrip hero={hero} palette={palette} />
                <button
                  type="button"
                  onClick={onOrderClick}
                  className={`mt-6 inline-flex items-center gap-2 px-7 py-3.5 text-sm font-bold text-white shadow-lg ${palette.radiusClass}`}
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  <Crown className="h-4 w-4" /> {hero.ctaText}
                </button>
                <HeroTrustPills hero={hero} palette={palette} />
              </div>
              <div className="lg:col-span-5">
                <HeroMediaFrame hero={hero} heroImg={heroImg} palette={palette} embedVideoUrl={embedVideoUrl} onOpenVideo={onOpenVideo} frameClass="rounded-2xl border-2" imgClass="h-[380px]" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* 9. Gourmet Kitchen Zine */
  if (engine === 'gourmet-kitchen-zine') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <div
          className="grid overflow-hidden rounded-3xl border shadow-xl lg:grid-cols-12"
          style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
        >
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
            {hero.badge && (
              <span
                className="inline-block w-fit rounded-md border border-dashed px-3 py-1 text-xs font-bold uppercase tracking-wider"
                style={{ borderColor: palette.primaryColor, color: palette.primaryColor }}
              >
                {hero.badge}
              </span>
            )}
            <h1 className={`mt-4 text-3xl leading-tight sm:text-5xl ${palette.headingFontClass}`}>
              {hero.headline}
            </h1>
            <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <button
              type="button"
              onClick={onOrderClick}
              className={`mt-6 inline-flex w-fit items-center gap-2 px-7 py-3.5 text-sm font-extrabold text-white shadow-md ${palette.radiusClass}`}
              style={{ backgroundColor: palette.primaryColor }}
            >
              <Flame className="h-4 w-4" /> {hero.ctaText}
            </button>
            <HeroTrustPills hero={hero} palette={palette} />
          </div>
          <div className="relative min-h-[340px] lg:col-span-6" style={{ backgroundColor: palette.primaryColor }}>
            <img src={heroImg} alt={hero.headline} className="h-full w-full object-cover" />
            {hero.priceLabel && (
              <div
                className="absolute right-5 top-5 flex h-24 w-24 -rotate-6 flex-col items-center justify-center rounded-full border-2 border-dashed border-white text-center text-white shadow-xl"
                style={{ backgroundColor: palette.primaryColor }}
              >
                <span className="text-[10px] font-bold uppercase">Today</span>
                <span className="text-sm font-extrabold">{hero.priceLabel}</span>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  /* 10. Editorial Book & Authority Desk */
  const peekItems = (benefits?.items || []).slice(0, 3);
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-sm">
            <div
              className="absolute -bottom-3 -right-3 h-full w-full rounded-2xl"
              style={{ backgroundColor: palette.primaryColor, opacity: 0.18 }}
            />
            <HeroMediaFrame hero={hero} heroImg={heroImg} palette={palette} embedVideoUrl={embedVideoUrl} onOpenVideo={onOpenVideo} frameClass="relative rounded-2xl" imgClass="h-[420px]" />
          </div>
        </div>
        <div className="lg:col-span-7">
          {hero.badge && (
            <span
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: palette.accentColor }}
            >
              <BookOpen className="h-3.5 w-3.5" /> {hero.badge}
            </span>
          )}
          <h1 className={`mt-4 text-3xl leading-tight sm:text-5xl ${palette.headingFontClass}`}>
            {hero.headline}
          </h1>
          <p className="mt-3 text-sm sm:text-base" style={{ color: palette.mutedText }}>
            {hero.subheadline}
          </p>
          {peekItems.length > 0 && (
            <div
              className="mt-5 space-y-2 rounded-2xl border-l-4 p-4 text-xs sm:text-sm"
              style={{
                borderColor: palette.primaryColor,
                backgroundColor: palette.surfaceColor,
              }}
            >
              <p className="font-bold uppercase tracking-wider" style={{ color: palette.primaryColor }}>
                Inside This Edition:
              </p>
              {peekItems.map((it, idx) => (
                <p key={idx} className="flex items-center gap-2 font-medium">
                  <Check className="h-3.5 w-3.5 shrink-0" style={{ color: palette.primaryColor }} />
                  {it.title} — <span style={{ color: palette.mutedText }}>{it.description}</span>
                </p>
              ))}
            </div>
          )}
          <HeroPriceStrip hero={hero} palette={palette} />
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOrderClick}
              className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-bold text-white shadow-lg ${palette.radiusClass}`}
              style={{ backgroundColor: palette.primaryColor }}
            >
              <ShoppingBag className="h-4 w-4" /> {hero.ctaText}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════ 3. PROBLEM VS SOLUTION ══════════════════════════════ */
export function FunnelProblemSolution({ engine, palette, problemSolution }) {
  const problems = problemSolution.problems || [];
  const solutions = problemSolution.solutions || [];

  /* Orchard Harvest: Full-width color-blocked 50/50 confrontation band */
  if (engine === 'orchard-harvest-poster') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="overflow-hidden rounded-3xl border shadow-lg md:grid md:grid-cols-2" style={{ borderColor: palette.borderColor }}>
          <div className="bg-stone-900 p-7 text-stone-100 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-widest text-rose-400">Regular Market Risk</p>
            <h3 className={`mt-2 text-2xl ${palette.headingFontClass}`}>{problemSolution.heading}</h3>
            <ul className="mt-5 space-y-3 text-sm text-stone-300">
              {problems.map((p, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="p-7 text-white sm:p-9" style={{ backgroundColor: palette.primaryColor }}>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-200">Our Direct Promise</p>
            <h3 className={`mt-2 text-2xl ${palette.headingFontClass}`}>Guaranteed Fresh Standard</h3>
            <ul className="mt-5 space-y-3 text-sm font-medium text-white/95">
              {solutions.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    );
  }

  /* Maison Editorial: Borderless editorial typography columns with center divider */
  if (engine === 'maison-editorial-magazine') {
    return (
      <section className="mx-auto max-w-5xl px-4 py-12">
        <div className="border-y py-10" style={{ borderColor: palette.borderColor }}>
          <h2 className="text-center font-serif text-2xl font-medium sm:text-3xl">
            {problemSolution.heading}
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-2 md:divide-x" style={{ borderColor: palette.borderColor }}>
            <div className="space-y-3 md:pr-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: palette.mutedText }}>
                01 / Ordinary Compromises
              </p>
              {problems.map((p, i) => (
                <p key={i} className="flex items-start gap-2.5 text-sm" style={{ color: palette.mutedText }}>
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                  {p}
                </p>
              ))}
            </div>
            <div className="space-y-3 md:pl-8" style={{ borderColor: palette.borderColor }}>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: palette.primaryColor }}>
                02 / The Atelier Craft Standard
              </p>
              {solutions.map((s, i) => (
                <p key={i} className="flex items-start gap-2.5 text-sm font-medium">
                  <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                  {s}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* CartFlows VSL: Vertical stacked high-contrast warning & solution boxes */
  if (engine === 'cartflows-vsl-longform') {
    return (
      <section className="mx-auto max-w-3xl px-4 py-10 space-y-4">
        <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>
          {problemSolution.heading}
        </h2>
        <div className="rounded-2xl border-2 border-rose-500/40 bg-rose-50/70 p-6 text-slate-900">
          <p className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
            Stop Wasting Money On These Common Issues:
          </p>
          <ul className="mt-3 space-y-2.5 text-sm font-medium">
            {problems.map((p, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border-2 border-emerald-500/50 bg-emerald-50/70 p-6 text-slate-900">
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Here Is What You Get Today:
          </p>
          <ul className="mt-3 space-y-2.5 text-sm font-bold">
            {solutions.map((s, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  /* Obsidian Cyber Tech: Terminal HUD glowing cards */
  if (engine === 'obsidian-cyber-tech') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>
          {problemSolution.heading}
        </h2>
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 font-mono text-xs sm:text-sm">
            <p className="font-bold uppercase tracking-widest text-rose-400">[Legacy Limitations]</p>
            <ul className="mt-4 space-y-3 text-slate-300">
              {problems.map((p, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div
            className="rounded-2xl border p-6 font-mono text-xs sm:text-sm"
            style={{
              borderColor: palette.accentColor,
              backgroundColor: 'rgba(14, 165, 233, 0.08)',
            }}
          >
            <p className="font-bold uppercase tracking-widest" style={{ color: palette.accentColor }}>
              [Next-Gen Architecture]
            </p>
            <ul className="mt-4 space-y-3 text-slate-100">
              {solutions.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <Zap className="mt-0.5 h-4 w-4 shrink-0" style={{ color: palette.accentColor }} />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    );
  }

  /* Default + Apothecary / Clinical / Gourmet / Bento / Royal / Book */
  const isDashed = engine === 'gourmet-kitchen-zine' || engine === 'organic-apothecary';
  const isBookmark = engine === 'editorial-book-academy';
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{problemSolution.heading}</h2>
        <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
          {problemSolution.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-5 md:grid-cols-2">
        <div
          className={`rounded-2xl p-6 ${isDashed ? 'border-2 border-dashed' : isBookmark ? 'border border-l-4 border-l-rose-500' : 'border'}`}
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            {engine === 'clinical-derma-lab' ? 'Common Skin & Wellness Concerns' : 'Common Market Problems'}
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            {problems.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          className={`rounded-2xl p-6 ${isDashed ? 'border-2 border-dashed' : isBookmark ? 'border border-l-4' : 'border-2'}`}
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.primaryColor }}
        >
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: palette.primaryColor }}>
            {engine === 'clinical-derma-lab' ? 'Clinical Formulation Action' : 'Our Upgraded Solution'}
          </p>
          <ul className="mt-4 space-y-3 text-sm font-medium">
            {solutions.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════ 4. BENEFITS ══════════════════════════════ */
export function FunnelBenefits({ engine, palette, benefits }) {
  const items = benefits.items || [];

  /* Bento & Obsidian Tech: Asymmetric 1st featured dark/accent tile mosaic */
  if (engine === 'bento-modern-saas' || engine === 'obsidian-cyber-tech') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{benefits.heading}</h2>
          <p className="text-sm" style={{ color: palette.mutedText }}>
            {benefits.subheading}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, idx) => {
            const IconComp = ICON_MAP[item.icon] || Sparkles;
            const isHeroTile = idx === 0;
            return (
              <div
                key={idx}
                className={`rounded-3xl border p-6 transition hover:-translate-y-0.5 ${
                  isHeroTile ? 'sm:col-span-2 text-white' : ''
                }`}
                style={{
                  backgroundColor: isHeroTile ? palette.primaryColor : palette.surfaceColor,
                  borderColor: palette.borderColor,
                }}
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: isHeroTile ? 'rgba(255,255,255,0.2)' : palette.softTint,
                    color: isHeroTile ? '#FFFFFF' : palette.primaryColor,
                  }}
                >
                  <IconComp className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                <p
                  className="mt-1.5 text-xs leading-relaxed sm:text-sm"
                  style={{ color: isHeroTile ? 'rgba(255,255,255,0.88)' : palette.mutedText }}
                >
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  /* Maison Editorial: Roman numeral pillars with top hairline */
  if (engine === 'maison-editorial-magazine') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-center font-serif text-2xl font-medium sm:text-3xl">{benefits.heading}</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, idx) => (
            <div key={idx} className="border-t-2 pt-4" style={{ borderColor: palette.primaryColor }}>
              <span className="font-serif text-2xl font-light" style={{ color: palette.primaryColor }}>
                {ROMAN_NUMERALS[idx] || idx + 1}
              </span>
              <h3 className="mt-2 font-serif text-lg font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  /* Orchard Harvest: 2x2 Giant watermark-numbered poster cards */
  if (engine === 'orchard-harvest-poster') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{benefits.heading}</h2>
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {items.map((item, idx) => {
            const IconComp = ICON_MAP[item.icon] || Sparkles;
            return (
              <div
                key={idx}
                className="relative overflow-hidden rounded-3xl border p-6"
                style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
              >
                <span
                  className="pointer-events-none absolute -bottom-3 right-4 font-serif text-7xl font-black opacity-10"
                  style={{ color: palette.primaryColor }}
                >
                  0{idx + 1}
                </span>
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white"
                    style={{ backgroundColor: palette.primaryColor }}
                  >
                    <IconComp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">{item.title}</h3>
                    <p className="mt-1 text-sm" style={{ color: palette.mutedText }}>
                      {item.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  /* Organic Apothecary: Horizontal ledger rows with thin hairline dividers */
  if (engine === 'organic-apothecary') {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10">
        <div className="text-center">
          <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{benefits.heading}</h2>
          <p className="mt-1.5 text-sm" style={{ color: palette.mutedText }}>
            {benefits.subheading}
          </p>
        </div>
        <div
          className="mt-7 divide-y rounded-3xl border px-6"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          {items.map((item, idx) => {
            const IconComp = ICON_MAP[item.icon] || Leaf;
            return (
              <div
                key={idx}
                className="flex flex-wrap items-center justify-between gap-4 py-5"
                style={{ borderColor: palette.borderColor }}
              >
                <div className="flex items-center gap-4">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-full"
                    style={{ backgroundColor: palette.softTint, color: palette.primaryColor }}
                  >
                    <IconComp className="h-5 w-5" />
                  </span>
                  <h3 className="text-base font-bold">{item.title}</h3>
                </div>
                <p className="max-w-md text-xs sm:text-sm" style={{ color: palette.mutedText }}>
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  /* Royal Heritage: Centered gold-ringed medallions */
  if (engine === 'royal-heritage-crest') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-center font-serif text-2xl font-semibold sm:text-3xl">{benefits.heading}</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, idx) => {
            const IconComp = ICON_MAP[item.icon] || Crown;
            return (
              <div
                key={idx}
                className="rounded-2xl border p-6 text-center"
                style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
              >
                <div
                  className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2"
                  style={{ borderColor: palette.accentColor, color: palette.primaryColor }}
                >
                  <IconComp className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-serif text-base font-bold">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: palette.mutedText }}>
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  /* CartFlows VSL: 2-col bold direct-response checkmark cards */
  if (engine === 'cartflows-vsl-longform') {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{benefits.heading}</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 rounded-xl border p-4 shadow-xs"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <h3 className="text-sm font-extrabold">{item.title}</h3>
                <p className="mt-0.5 text-xs" style={{ color: palette.mutedText }}>
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  /* Clinical + Gourmet + Book */
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{benefits.heading}</h2>
        <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
          {benefits.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        {items.map((item, idx) => {
          const IconComp = ICON_MAP[item.icon] || Sparkles;
          return (
            <div
              key={idx}
              className={`flex items-start gap-4 rounded-2xl border p-5 ${
                engine === 'gourmet-kitchen-zine' ? 'border-t-4' : ''
              }`}
              style={{
                backgroundColor: palette.surfaceColor,
                borderColor: palette.borderColor,
                borderTopColor: engine === 'gourmet-kitchen-zine' ? palette.primaryColor : undefined,
              }}
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: palette.primaryColor }}
              >
                <IconComp className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ══════════════════════════════ 5. GALLERY ══════════════════════════════ */
export function FunnelGallery({ engine, palette, gallery }) {
  const imgs = (gallery?.images || []).filter((g) => g.url);
  const [activeSlide, setActiveSlide] = useState(0);
  if (imgs.length === 0) return null;

  /* Obsidian Tech: Interactive Widescreen + Clickable Thumbnails */
  if (engine === 'obsidian-cyber-tech') {
    const current = imgs[activeSlide] || imgs[0];
    return (
      <section className="mx-auto max-w-5xl px-4 py-10">
        <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{gallery.heading}</h2>
        <div
          className="mt-6 overflow-hidden rounded-3xl border"
          style={{ borderColor: palette.accentColor, backgroundColor: palette.surfaceColor }}
        >
          <img src={current.url} alt={current.caption || 'Tech showcase'} className="h-[340px] w-full object-cover sm:h-[420px]" />
          {current.caption && (
            <div className="border-t px-5 py-3 font-mono text-xs" style={{ borderColor: palette.borderColor, color: palette.accentColor }}>
              {current.caption}
            </div>
          )}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {imgs.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveSlide(i)}
              className="overflow-hidden rounded-2xl border-2 transition"
              style={{
                borderColor: activeSlide === i ? palette.accentColor : palette.borderColor,
                opacity: activeSlide === i ? 1 : 0.65,
              }}
            >
              <img src={img.url} alt={img.caption} className="aspect-[16/9] w-full object-cover" />
            </button>
          ))}
        </div>
      </section>
    );
  }

  /* Organic Apothecary & Bento: Asymmetric 1-Large + 2-Stacked Grid */
  if (engine === 'organic-apothecary' || engine === 'bento-modern-saas') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{gallery.heading}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-12">
          <figure
            className="overflow-hidden rounded-3xl border md:col-span-7"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <img src={imgs[0].url} alt={imgs[0].caption} className="h-[300px] w-full object-cover sm:h-[380px]" />
            {imgs[0].caption && (
              <figcaption className="px-5 py-3 text-sm font-medium" style={{ color: palette.mutedText }}>
                {imgs[0].caption}
              </figcaption>
            )}
          </figure>
          <div className="grid gap-4 md:col-span-5">
            {imgs.slice(1, 3).map((img, i) => (
              <figure
                key={i}
                className="overflow-hidden rounded-2xl border"
                style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
              >
                <img src={img.url} alt={img.caption} className="h-40 w-full object-cover" />
                {img.caption && (
                  <figcaption className="px-4 py-2 text-xs" style={{ color: palette.mutedText }}>
                    {img.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </div>
      </section>
    );
  }

  /* Orchard Harvest: Tilted Polaroid Filmstrip */
  if (engine === 'orchard-harvest-poster') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{gallery.heading}</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {imgs.map((img, i) => (
            <figure
              key={i}
              className={`rounded-2xl border bg-white p-3 pb-4 text-slate-900 shadow-lg transition hover:rotate-0 ${
                i === 0 ? '-rotate-2' : i === 2 ? 'rotate-2' : ''
              }`}
              style={{ borderColor: palette.borderColor }}
            >
              <img src={img.url} alt={img.caption} className="aspect-[4/3] w-full rounded-xl object-cover" />
              <figcaption className="mt-3 text-center font-serif text-sm font-semibold">{img.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    );
  }

  /* Royal Heritage: Gold-Framed Museum Cards */
  if (engine === 'royal-heritage-crest') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-center font-serif text-2xl font-semibold sm:text-3xl">{gallery.heading}</h2>
        <div className="mt-7 grid gap-5 sm:grid-cols-3">
          {imgs.map((img, i) => (
            <figure
              key={i}
              className="rounded-2xl border-2 p-2.5"
              style={{ borderColor: palette.accentColor, backgroundColor: palette.surfaceColor }}
            >
              <img src={img.url} alt={img.caption} className="aspect-[4/3] w-full rounded-xl object-cover" />
              {img.caption && (
                <figcaption className="pt-3 text-center font-serif text-xs font-medium" style={{ color: palette.mutedText }}>
                  {img.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      </section>
    );
  }

  /* Default + Lookbook / Clinical / VSL / Gourmet / Book */
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{gallery.heading}</h2>
        <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
          {gallery.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        {imgs.map((img, i) => (
          <figure
            key={i}
            className={`overflow-hidden rounded-2xl border ${
              engine === 'maison-editorial-magazine' && i === 1 ? 'sm:-translate-y-3 shadow-lg' : ''
            }`}
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <img
              src={img.url}
              alt={img.caption || 'Gallery'}
              className={`${engine === 'maison-editorial-magazine' ? 'aspect-[3/4]' : 'aspect-[4/3]'} w-full object-cover`}
            />
            {img.caption && (
              <figcaption className="px-4 py-3 text-xs font-medium sm:text-sm" style={{ color: palette.mutedText }}>
                {img.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}

/* ══════════════════════════════ 6. COMPARISON ══════════════════════════════ */
export function FunnelComparison({ engine, palette, comparison }) {
  const rows = comparison.rows || [];

  /* Orchard Harvest: Dual VS Showdown Cards with Center VS Badge */
  if (engine === 'orchard-harvest-poster' || engine === 'bento-modern-saas') {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10">
        <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{comparison.heading}</h2>
        <div className="relative mt-8 grid gap-5 md:grid-cols-2">
          <div
            className="rounded-3xl border-2 p-6 shadow-md"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.primaryColor }}
          >
            <p className="text-sm font-extrabold uppercase tracking-wider" style={{ color: palette.primaryColor }}>
              {comparison.ourLabel || 'Our Official Batch'}
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              {rows.map((r, i) => (
                <li key={i} className="flex items-start justify-between gap-2 border-b pb-2 last:border-none" style={{ borderColor: palette.borderColor }}>
                  <span style={{ color: palette.mutedText }}>{r.feature}</span>
                  <span className="font-bold text-emerald-600">{r.ours}</span>
                </li>
              ))}
            </ul>
          </div>
          <div
            className="rounded-3xl border p-6 opacity-85"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <p className="text-sm font-extrabold uppercase tracking-wider" style={{ color: palette.mutedText }}>
              {comparison.otherLabel || 'Regular Local Market'}
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              {rows.map((r, i) => (
                <li key={i} className="flex items-start justify-between gap-2 border-b pb-2 last:border-none" style={{ borderColor: palette.borderColor }}>
                  <span style={{ color: palette.mutedText }}>{r.feature}</span>
                  <span className="font-medium text-rose-500">{r.others}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    );
  }

  /* Gourmet Kitchen Zine: Dark Menu/Chalkboard Comparison */
  if (engine === 'gourmet-kitchen-zine') {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-3xl bg-stone-900 p-6 text-stone-100 shadow-2xl sm:p-9">
          <h2 className="text-center font-serif text-2xl font-bold text-amber-300 sm:text-3xl">
            {comparison.heading}
          </h2>
          <div className="mt-6 space-y-3">
            {rows.map((r, i) => (
              <div
                key={i}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-stone-700 pb-3 text-xs sm:text-sm"
              >
                <span className="font-semibold text-stone-300">{r.feature}</span>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-emerald-400">✓ {r.ours}</span>
                  <span className="text-stone-500 line-through">{r.others}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  /* Organic Apothecary / Default Comparison Matrix */
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{comparison.heading}</h2>
      <div
        className="mt-7 overflow-hidden rounded-2xl border shadow-sm"
        style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
      >
        <div
          className="grid grid-cols-12 border-b px-4 py-3.5 text-xs font-bold uppercase tracking-wider sm:px-6"
          style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
        >
          <div className="col-span-5">Standard</div>
          <div
            className="col-span-4 rounded-lg py-1 text-center text-white"
            style={{ backgroundColor: palette.primaryColor }}
          >
            {comparison.ourLabel || 'Our Batch'}
          </div>
          <div className="col-span-3 self-center text-center" style={{ color: palette.mutedText }}>
            {comparison.otherLabel || 'Others'}
          </div>
        </div>
        {rows.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-12 items-center border-b px-4 py-3.5 text-xs last:border-none sm:px-6 sm:text-sm"
            style={{ borderColor: palette.borderColor }}
          >
            <div className="col-span-5 font-semibold">{row.feature}</div>
            <div className="col-span-4 flex items-center justify-center gap-1.5 text-center font-bold text-emerald-600">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{row.ours}</span>
            </div>
            <div className="col-span-3 text-center text-xs" style={{ color: palette.mutedText }}>
              {row.others}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ══════════════════════════════ 7. TIMELINE ══════════════════════════════ */
export function FunnelTimeline({ engine, palette, timeline }) {
  const steps = timeline.steps || [];

  /* Clinical Lab: Vertical Spine Timeline with Milestone Progress */
  if (engine === 'clinical-derma-lab') {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <div className="text-center">
          <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{timeline.heading}</h2>
          <p className="mt-1.5 text-sm" style={{ color: palette.mutedText }}>
            {timeline.subheading}
          </p>
        </div>
        <div className="relative mt-8 space-y-6 border-l-2 pl-7" style={{ borderColor: palette.primaryColor }}>
          {steps.map((st, idx) => (
            <div
              key={idx}
              className="relative rounded-2xl border p-5"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <span
                className="absolute -left-[37px] top-6 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-white"
                style={{ backgroundColor: palette.primaryColor }}
              >
                {idx + 1}
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: palette.primaryColor }}>
                  {st.stepLabel}
                </span>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round(((idx + 1) / Math.max(1, steps.length)) * 100))}%`,
                      backgroundColor: palette.primaryColor,
                    }}
                  />
                </div>
              </div>
              <h3 className="mt-2 text-lg font-bold">{st.title}</h3>
              <p className="mt-1 text-sm" style={{ color: palette.mutedText }}>
                {st.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  /* Royal Heritage Crest: Centered Stacked Fragrance/Craftsmanship Pyramid */
  if (engine === 'royal-heritage-crest') {
    return (
      <section className="mx-auto max-w-3xl px-4 py-10">
        <div className="text-center">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">{timeline.heading}</h2>
          <p className="mt-1.5 text-sm" style={{ color: palette.mutedText }}>
            {timeline.subheading}
          </p>
        </div>
        <div className="mt-7 space-y-4">
          {steps.map((st, idx) => (
            <div
              key={idx}
              className="rounded-2xl border-2 p-5 text-center"
              style={{
                borderColor: idx === steps.length - 1 ? palette.accentColor : palette.borderColor,
                backgroundColor: palette.surfaceColor,
              }}
            >
              <span
                className="inline-block rounded-full px-3.5 py-0.5 text-[11px] font-bold uppercase tracking-widest text-white"
                style={{ backgroundColor: palette.accentColor }}
              >
                {st.stepLabel}
              </span>
              <h3 className="mt-2 font-serif text-xl font-semibold">{st.title}</h3>
              <p className="mt-1 text-sm" style={{ color: palette.mutedText }}>
                {st.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  /* Organic Apothecary / Orchard / Others: Connected Step Cards */
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{timeline.heading}</h2>
        <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
          {timeline.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {steps.map((step, idx) => (
          <div
            key={idx}
            className="relative rounded-2xl border p-6"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: palette.primaryColor }}
              >
                {step.stepLabel}
              </span>
              {idx < steps.length - 1 && (
                <ArrowRight className="hidden h-4 w-4 md:block" style={{ color: palette.primaryColor }} />
              )}
            </div>
            <h3 className="mt-3 text-lg font-bold">{step.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ══════════════════════════════ 8. REVIEWS ══════════════════════════════ */
export function FunnelReviews({ engine, palette, reviews }) {
  const items = reviews.items || [];

  /* Maison Editorial & Royal: Large Centered Pull-Quote + Small Secondary Quotes */
  if (engine === 'maison-editorial-magazine' && items.length > 0) {
    const featured = items[0];
    return (
      <section id="funnel-reviews" className="mx-auto max-w-5xl px-4 py-12">
        <div className="rounded-3xl border p-8 text-center sm:p-12" style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}>
          <div className="flex justify-center gap-1 text-amber-500">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="h-4 w-4 fill-current" />
            ))}
          </div>
          <blockquote className="mx-auto mt-4 max-w-3xl font-serif text-xl italic leading-relaxed sm:text-3xl">
            “{featured.comment}”
          </blockquote>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em]" style={{ color: palette.primaryColor }}>
            — {featured.name}{featured.city ? `, ${featured.city}` : ''}
          </p>
          {items.length > 1 && (
            <div className="mt-8 grid gap-4 border-t pt-6 text-left sm:grid-cols-2" style={{ borderColor: palette.borderColor }}>
              {items.slice(1).map((r, i) => (
                <div key={i} className="text-xs sm:text-sm">
                  <p style={{ color: palette.mutedText }}>“{r.comment}”</p>
                  <p className="mt-1 font-bold">{r.name} · {r.city}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  /* Clinical Lab: Star Rating Breakdown Box + Verified Reviews Stream */
  if (engine === 'clinical-derma-lab') {
    return (
      <section id="funnel-reviews" className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-6 lg:grid-cols-12">
          <div
            className="rounded-3xl border p-6 lg:col-span-4"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: palette.primaryColor }}>
              Verified Patient Rating
            </p>
            <p className="mt-2 text-5xl font-extrabold">4.9</p>
            <div className="mt-2 flex gap-1 text-amber-500">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="h-4 w-4 fill-current" />
              ))}
            </div>
            <p className="mt-2 text-xs" style={{ color: palette.mutedText }}>
              {reviews.ratingSummary}
            </p>
            <div className="mt-4 space-y-1.5 text-xs">
              {[
                ['5 ★', '92%'],
                ['4 ★', '7%'],
                ['3 ★', '1%'],
              ].map(([lbl, pct]) => (
                <div key={lbl} className="flex items-center gap-2">
                  <span className="w-7 font-semibold">{lbl}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full" style={{ width: pct, backgroundColor: palette.primaryColor }} />
                  </div>
                  <span className="w-8 text-right">{pct}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
            {items.map((rev, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-2xl border p-5"
                style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
              >
                <p className="text-xs leading-relaxed sm:text-sm">“{rev.comment}”</p>
                <div className="mt-4 border-t pt-3 text-xs" style={{ borderColor: palette.borderColor }}>
                  <p className="font-bold">{rev.name}</p>
                  <p style={{ color: palette.mutedText }}>{rev.city} · Verified</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  /* Default Review Grid */
  return (
    <section id="funnel-reviews" className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{reviews.heading}</h2>
        {reviews.ratingSummary && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: palette.accentColor }}>
            <Star className="h-4 w-4 fill-current" />
            {reviews.ratingSummary}
          </p>
        )}
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {items.map((rev, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-2xl border p-5"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <div>
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: Number(rev.rating || 5) }).map((_, s) => (
                  <Star key={s} className="h-3.5 w-3.5 fill-current" />
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed">“{rev.comment}”</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs" style={{ borderColor: palette.borderColor }}>
              <div>
                <p className="font-bold">{rev.name}</p>
                {rev.city && <p style={{ color: palette.mutedText }}>{rev.city}</p>}
              </div>
              {rev.verified !== false && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                  <CheckCircle2 className="h-3 w-3" /> Verified
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ══════════════════════════════ 9. FAQ ══════════════════════════════ */
export function FunnelFaq({ engine, palette, faq, openFaqIndex, setOpenFaqIndex }) {
  const items = faq.items || [];

  /* Orchard Harvest: 2-Column Open Q&A Grid (no accordion click needed) */
  if (engine === 'orchard-harvest-poster' || engine === 'bento-modern-saas') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{faq.heading}</h2>
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-2xl border p-5"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <h3 className="text-sm font-bold sm:text-base" style={{ color: palette.primaryColor }}>
                {item.question}
              </h3>
              <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  /* Organic Apothecary: 2-Column Sticky Left Heading + Right Accordion */
  if (engine === 'organic-apothecary') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{faq.heading}</h2>
            <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
              Quick clarity on purity, storage, and Cash on Delivery across Bangladesh.
            </p>
          </div>
          <div className="space-y-3 lg:col-span-8">
            {items.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border"
                  style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-bold"
                  >
                    <span>{item.question}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div
                      className="border-t px-5 py-3.5 text-xs leading-relaxed sm:text-sm"
                      style={{ borderColor: palette.borderColor, color: palette.mutedText }}
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  /* Default Accordion */
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{faq.heading}</h2>
      <div className="mt-6 space-y-3">
        {items.map((item, idx) => {
          const isOpen = openFaqIndex === idx;
          return (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <button
                type="button"
                onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-bold sm:text-base"
              >
                <span>{item.question}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div
                  className="border-t px-5 py-3.5 text-xs leading-relaxed sm:text-sm"
                  style={{ borderColor: palette.borderColor, color: palette.mutedText }}
                >
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
