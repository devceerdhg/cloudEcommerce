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
  Minus,
  Moon,
  Package,
  Phone,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Smile,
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
  sparkles: Star,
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

  if (engine === 'maison-editorial-magazine' || engine === 'royal-heritage-crest') {
    return (
      <div
        className="border-b px-4 py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.2em]"
        style={{ borderColor: palette.borderColor, color: palette.mutedText }}
      >
        <span>{announcement.text}</span>
        {announcement.showCountdown && clockString && (
          <span className="ml-3 font-mono font-semibold tabular-nums" style={{ color: palette.primaryColor }}>
            · {clockString}
          </span>
        )}
      </div>
    );
  }

  if (engine === 'bento-modern-saas') {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-4">
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-full border px-4 py-2 text-xs font-medium"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: palette.primaryColor }} />
            {announcement.text}
          </span>
          {announcement.showCountdown && clockString && (
            <span className="font-mono text-[11px] font-semibold tabular-nums" style={{ color: palette.primaryColor }}>
              {clockString}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="border-b px-4 py-2.5 text-center text-xs font-medium text-white"
      style={{ backgroundColor: palette.primaryColor, borderColor: palette.borderColor }}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span>{announcement.text}</span>
        {announcement.showCountdown && clockString && (
          <span className="inline-flex items-center gap-1.5 rounded bg-black/20 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums">
            <Clock className="h-3 w-3 opacity-80" />
            {clockString}
          </span>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════ HERO HELPERS ══════════════════════════════ */
function HeroPriceStrip({ hero, palette, centered = false }) {
  if (!hero.priceLabel) return null;
  return (
    <div className={`mt-5 flex flex-wrap items-baseline gap-3 ${centered ? 'justify-center' : ''}`}>
      <span className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: palette.textColor }}>
        {hero.priceLabel}
      </span>
      {hero.originalPriceLabel && (
        <span className="text-sm line-through" style={{ color: palette.subtleText }}>
          {hero.originalPriceLabel}
        </span>
      )}
    </div>
  );
}

function HeroTrustRow({ hero, palette, centered = false }) {
  if (!hero.trustPills?.length) return null;
  return (
    <div
      className={`mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-5 text-xs ${
        centered ? 'justify-center' : ''
      }`}
      style={{ borderColor: palette.borderColor, color: palette.mutedText }}
    >
      {hero.trustPills.map((pill, i) => (
        <span key={i} className="inline-flex items-center gap-1.5 font-medium">
          <Check className="h-3.5 w-3.5 shrink-0" style={{ color: palette.primaryColor }} />
          {pill}
        </span>
      ))}
    </div>
  );
}

function HeroMediaFrame({
  hero,
  heroImg,
  palette,
  embedVideoUrl,
  onOpenVideo,
  frameClass = 'rounded-2xl',
  imgClass = 'h-[360px] sm:h-[460px]',
}) {
  return (
    <div
      className={`group relative overflow-hidden border ${frameClass}`}
      style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
    >
      <img
        src={heroImg}
        alt={hero.headline}
        className={`w-full object-cover transition duration-700 group-hover:scale-[1.02] ${imgClass}`}
      />
      {embedVideoUrl && (
        <button
          type="button"
          onClick={onOpenVideo}
          className="absolute inset-0 flex items-center justify-center bg-black/25 text-white transition hover:bg-black/40"
        >
          <span className="flex items-center gap-2 rounded-full bg-black/75 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
            <PlayCircle className="h-4 w-4" /> Watch Film
          </span>
        </button>
      )}
    </div>
  );
}

/* ══════════════════════════════ 2. HERO ══════════════════════════════ */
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

  /* 1. CartFlows VSL Longform — Clean Centered Editorial Sales Stage */
  if (engine === 'cartflows-vsl-longform') {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 text-center sm:py-16">
        {hero.badge && (
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.2em]"
            style={{ color: palette.primaryColor }}
          >
            {hero.badge}
          </p>
        )}
        <h1
          className={`mx-auto mt-3 max-w-3xl text-3xl leading-[1.12] sm:text-5xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {hero.headline}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
          {hero.subheadline}
        </p>

        <div className="mx-auto mt-8 max-w-3xl">
          {embedVideoUrl ? (
            <div
              className="aspect-video w-full overflow-hidden rounded-xl border shadow-lg"
              style={{ borderColor: palette.borderColor }}
            >
              <iframe
                src={embedVideoUrl}
                title="Product Video"
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <HeroMediaFrame
              hero={hero}
              heroImg={heroImg}
              palette={palette}
              embedVideoUrl={embedVideoUrl}
              onOpenVideo={onOpenVideo}
              frameClass="rounded-xl shadow-md"
              imgClass="h-[300px] sm:h-[420px]"
            />
          )}
        </div>

        <HeroPriceStrip hero={hero} palette={palette} centered />
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onOrderClick}
            className={`inline-flex items-center gap-2 px-8 py-4 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
            style={{ backgroundColor: palette.primaryColor }}
          >
            <span>{hero.ctaText || 'Order Now'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <HeroTrustRow hero={hero} palette={palette} centered />
      </section>
    );
  }

  /* 2. Orchard Harvest Poster — Full-Bleed Editorial Banner + Clean Spec Strip */
  if (engine === 'orchard-harvest-poster') {
    const statItems = (hero.trustPills || []).slice(0, 3);
    return (
      <section className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
        <div
          className="relative overflow-hidden rounded-2xl border"
          style={{ borderColor: palette.borderColor }}
        >
          <img src={heroImg} alt={hero.headline} className="h-[380px] w-full object-cover sm:h-[500px]" />
          <div
            className="absolute inset-0 flex items-end p-6 sm:p-12"
            style={{
              background: 'linear-gradient(180deg, rgba(0,0,0,0.05) 35%, rgba(16,15,12,0.82) 100%)',
            }}
          >
            <div className="max-w-2xl text-white">
              {hero.badge && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200/90">
                  {hero.badge}
                </p>
              )}
              <h1
                className={`mt-2.5 text-2xl leading-tight sm:text-5xl ${palette.headingFontClass}`}
                style={{ fontFamily: palette.headingFontFamily }}
              >
                {hero.headline}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                {hero.subheadline}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOrderClick}
                  className={`inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  {hero.ctaText || 'Order Harvest Crate'} <ArrowRight className="h-4 w-4" />
                </button>
                {hero.priceLabel && (
                  <span className="text-xl font-semibold text-white/95">{hero.priceLabel}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {statItems.length > 0 && (
          <div
            className="mt-4 grid divide-y rounded-xl border sm:grid-cols-3 sm:divide-x sm:divide-y-0"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            {statItems.map((pill, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 px-5 py-3.5 text-xs font-medium"
                style={{ borderColor: palette.borderColor }}
              >
                <Check className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                <span>{pill}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  /* 3. Organic Apothecary — Refined Editorial Split with Soft Arch Portrait */
  if (engine === 'organic-apothecary') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            {hero.badge && (
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: palette.accentColor }}
              >
                {hero.badge}
              </p>
            )}
            <h1
              className={`mt-3 text-3xl leading-[1.12] sm:text-5xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              {hero.headline}
            </h1>
            <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <HeroPriceStrip hero={hero} palette={palette} />
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOrderClick}
                className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
                style={{ backgroundColor: palette.primaryColor }}
              >
                {hero.ctaText} <ArrowRight className="h-4 w-4" />
              </button>
              {hero.secondaryCtaText && (
                <button
                  type="button"
                  onClick={onSecondaryClick}
                  className={`border px-5 py-3.5 text-sm font-medium transition hover:opacity-75 ${palette.radiusClass}`}
                  style={{ borderColor: palette.borderColor }}
                >
                  {hero.secondaryCtaText}
                </button>
              )}
            </div>
            <HeroTrustRow hero={hero} palette={palette} />
          </div>

          <div className="lg:col-span-6">
            <HeroMediaFrame
              hero={hero}
              heroImg={heroImg}
              palette={palette}
              embedVideoUrl={embedVideoUrl}
              onOpenVideo={onOpenVideo}
              frameClass="rounded-t-[160px] rounded-b-2xl"
              imgClass="h-[380px] sm:h-[490px]"
            />
          </div>
        </div>
      </section>
    );
  }

  /* 4. Obsidian Cyber Tech — Clean Matte Dark Hardware Showcase (No Cheesy Glow Blobs) */
  if (engine === 'obsidian-cyber-tech') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            {hero.badge && (
              <p
                className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]"
                style={{ color: palette.accentColor }}
              >
                {hero.badge}
              </p>
            )}
            <h1
              className={`mt-3 text-3xl leading-[1.1] sm:text-5xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              {hero.headline}
            </h1>
            <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <HeroPriceStrip hero={hero} palette={palette} />
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOrderClick}
                className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
                style={{ backgroundColor: palette.primaryColor }}
              >
                {hero.ctaText} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <HeroTrustRow hero={hero} palette={palette} />
          </div>
          <div className="lg:col-span-6">
            <HeroMediaFrame
              hero={hero}
              heroImg={heroImg}
              palette={palette}
              embedVideoUrl={embedVideoUrl}
              onOpenVideo={onOpenVideo}
              frameClass="rounded-xl"
              imgClass="h-[340px] sm:h-[450px]"
            />
          </div>
        </div>
      </section>
    );
  }

  /* 5. Maison Editorial Magazine — 60/40 Fashion Lookbook Spread */
  if (engine === 'maison-editorial-magazine') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <HeroMediaFrame
              hero={hero}
              heroImg={heroImg}
              palette={palette}
              embedVideoUrl={embedVideoUrl}
              onOpenVideo={onOpenVideo}
              frameClass="rounded-sm"
              imgClass="h-[420px] sm:h-[540px]"
            />
          </div>
          <div className="lg:col-span-5">
            {hero.badge && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: palette.primaryColor }}>
                {hero.badge}
              </p>
            )}
            <h1
              className={`mt-3 text-3xl leading-[1.12] sm:text-5xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              {hero.headline}
            </h1>
            <div className="my-5 h-px w-12" style={{ backgroundColor: palette.primaryColor }} />
            <p className="text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <HeroPriceStrip hero={hero} palette={palette} />
            <button
              type="button"
              onClick={onOrderClick}
              className={`mt-7 inline-flex w-full items-center justify-center gap-2 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:opacity-90 ${palette.radiusClass}`}
              style={{ backgroundColor: palette.primaryColor }}
            >
              {hero.ctaText} <ArrowRight className="h-4 w-4" />
            </button>
            <HeroTrustRow hero={hero} palette={palette} />
          </div>
        </div>
      </section>
    );
  }

  /* 6. Clinical Derma Lab — Clean Architectural Formulation Split */
  if (engine === 'clinical-derma-lab') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            {hero.badge && (
              <span
                className="inline-block rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
                style={{ borderColor: palette.borderColor, color: palette.primaryColor, backgroundColor: palette.surfaceColor }}
              >
                {hero.badge}
              </span>
            )}
            <h1
              className={`mt-4 text-3xl leading-[1.12] sm:text-5xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              {hero.headline}
            </h1>
            <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <HeroPriceStrip hero={hero} palette={palette} />
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOrderClick}
                className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
                style={{ backgroundColor: palette.primaryColor }}
              >
                {hero.ctaText} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <HeroTrustRow hero={hero} palette={palette} />
          </div>
          <div className="lg:col-span-6">
            <HeroMediaFrame
              hero={hero}
              heroImg={heroImg}
              palette={palette}
              embedVideoUrl={embedVideoUrl}
              onOpenVideo={onOpenVideo}
              frameClass="rounded-2xl"
              imgClass="h-[360px] sm:h-[460px]"
            />
          </div>
        </div>
      </section>
    );
  }

  /* 7. Bento Modern SaaS — Modular 12-Col Bento Hero */
  if (engine === 'bento-modern-saas') {
    const miniSpecs = (benefits?.items || []).slice(0, 2);
    return (
      <section className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <div className="grid gap-4 lg:grid-cols-12">
          <div
            className="flex flex-col justify-between rounded-2xl border p-7 sm:p-10 lg:col-span-7"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <div>
              {hero.badge && (
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.18em]"
                  style={{ color: palette.accentColor }}
                >
                  {hero.badge}
                </p>
              )}
              <h1
                className={`mt-3 text-3xl leading-[1.12] sm:text-4xl ${palette.headingFontClass}`}
                style={{ fontFamily: palette.headingFontFamily }}
              >
                {hero.headline}
              </h1>
              <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
                {hero.subheadline}
              </p>
            </div>
            <div>
              <HeroPriceStrip hero={hero} palette={palette} />
              <div className="mt-6">
                <button
                  type="button"
                  onClick={onOrderClick}
                  className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  <ShoppingBag className="h-4 w-4" /> {hero.ctaText}
                </button>
              </div>
              <HeroTrustRow hero={hero} palette={palette} />
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:col-span-5">
            <HeroMediaFrame
              hero={hero}
              heroImg={heroImg}
              palette={palette}
              embedVideoUrl={embedVideoUrl}
              onOpenVideo={onOpenVideo}
              frameClass="rounded-2xl"
              imgClass="h-[280px] sm:h-[320px]"
            />
            <div className="grid grid-cols-2 gap-4">
              {miniSpecs.map((sp, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border p-4"
                  style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
                >
                  <p className="text-xs font-semibold" style={{ color: palette.textColor }}>
                    {sp.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed" style={{ color: palette.mutedText }}>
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

  /* 8. Royal Heritage Crest — Subtle Muted Gold Bordered Atelier */
  if (engine === 'royal-heritage-crest') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div
          className="rounded-2xl border p-6 sm:p-12"
          style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
        >
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {hero.badge && (
                <p
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em]"
                  style={{ color: palette.accentColor }}
                >
                  <Crown className="h-3.5 w-3.5" /> {hero.badge}
                </p>
              )}
              <h1
                className={`mt-3 text-3xl leading-[1.12] sm:text-5xl ${palette.headingFontClass}`}
                style={{ fontFamily: palette.headingFontFamily }}
              >
                {hero.headline}
              </h1>
              <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
                {hero.subheadline}
              </p>
              <HeroPriceStrip hero={hero} palette={palette} />
              <button
                type="button"
                onClick={onOrderClick}
                className={`mt-7 inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
                style={{ backgroundColor: palette.primaryColor }}
              >
                {hero.ctaText} <ArrowRight className="h-4 w-4" />
              </button>
              <HeroTrustRow hero={hero} palette={palette} />
            </div>
            <div className="lg:col-span-5">
              <HeroMediaFrame
                hero={hero}
                heroImg={heroImg}
                palette={palette}
                embedVideoUrl={embedVideoUrl}
                onOpenVideo={onOpenVideo}
                frameClass="rounded-xl"
                imgClass="h-[360px] sm:h-[420px]"
              />
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* 9. Gourmet Kitchen Zine — 50/50 Crisp Split Card */
  if (engine === 'gourmet-kitchen-zine') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div
          className="grid overflow-hidden rounded-2xl border lg:grid-cols-12"
          style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
        >
          <div className="flex flex-col justify-center p-7 sm:p-11 lg:col-span-6">
            {hero.badge && (
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: palette.accentColor }}
              >
                {hero.badge}
              </p>
            )}
            <h1
              className={`mt-3 text-3xl leading-[1.14] sm:text-5xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              {hero.headline}
            </h1>
            <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {hero.subheadline}
            </p>
            <HeroPriceStrip hero={hero} palette={palette} />
            <button
              type="button"
              onClick={onOrderClick}
              className={`mt-7 inline-flex w-fit items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
              style={{ backgroundColor: palette.primaryColor }}
            >
              {hero.ctaText} <ArrowRight className="h-4 w-4" />
            </button>
            <HeroTrustRow hero={hero} palette={palette} />
          </div>
          <div className="min-h-[340px] lg:col-span-6">
            <img src={heroImg} alt={hero.headline} className="h-full w-full object-cover" />
          </div>
        </div>
      </section>
    );
  }

  /* 10. Editorial Book & Authority Desk */
  const peekItems = (benefits?.items || []).slice(0, 3);
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <HeroMediaFrame
            hero={hero}
            heroImg={heroImg}
            palette={palette}
            embedVideoUrl={embedVideoUrl}
            onOpenVideo={onOpenVideo}
            frameClass="rounded-xl shadow-lg"
            imgClass="h-[380px] sm:h-[440px]"
          />
        </div>
        <div className="lg:col-span-7">
          {hero.badge && (
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: palette.accentColor }}
            >
              {hero.badge}
            </p>
          )}
          <h1
            className={`mt-3 text-3xl leading-[1.12] sm:text-5xl ${palette.headingFontClass}`}
            style={{ fontFamily: palette.headingFontFamily }}
          >
            {hero.headline}
          </h1>
          <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
            {hero.subheadline}
          </p>
          {peekItems.length > 0 && (
            <div
              className="mt-5 space-y-2 border-l-2 pl-4 text-xs sm:text-sm"
              style={{ borderColor: palette.primaryColor }}
            >
              {peekItems.map((it, idx) => (
                <p key={idx}>
                  <span className="font-semibold">{it.title}:</span>{' '}
                  <span style={{ color: palette.mutedText }}>{it.description}</span>
                </p>
              ))}
            </div>
          )}
          <HeroPriceStrip hero={hero} palette={palette} />
          <div className="mt-6">
            <button
              type="button"
              onClick={onOrderClick}
              className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
              style={{ backgroundColor: palette.primaryColor }}
            >
              <ShoppingBag className="h-4 w-4" /> {hero.ctaText}
            </button>
          </div>
          <HeroTrustRow hero={hero} palette={palette} />
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════ 3. PROBLEM VS SOLUTION ══════════════════════════════ */
export function FunnelProblemSolution({ engine, palette, problemSolution }) {
  const problems = problemSolution.problems || [];
  const solutions = problemSolution.solutions || [];

  if (engine === 'orchard-harvest-poster') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div
          className="overflow-hidden rounded-2xl border md:grid md:grid-cols-2"
          style={{ borderColor: palette.borderColor }}
        >
          <div className="p-7 sm:p-10" style={{ backgroundColor: palette.surfaceColor }}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: palette.subtleText }}>
              Typical Market Batch
            </p>
            <h3
              className={`mt-2 text-2xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              {problemSolution.heading}
            </h3>
            <ul className="mt-5 space-y-3 text-sm" style={{ color: palette.mutedText }}>
              {problems.map((p, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <X className="mt-0.5 h-4 w-4 shrink-0 opacity-55" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="p-7 text-white sm:p-10" style={{ backgroundColor: palette.primaryColor }}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">
              Our Direct Standard
            </p>
            <h3
              className={`mt-2 text-2xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              Verified Freshness
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-white/95">
              {solutions.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-12">
      <div className="border-y py-10" style={{ borderColor: palette.borderColor }}>
        <div className="max-w-2xl">
          <h2
            className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
            style={{ fontFamily: palette.headingFontFamily }}
          >
            {problemSolution.heading}
          </h2>
          {problemSolution.subheading && (
            <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
              {problemSolution.subheading}
            </p>
          )}
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border p-6" style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: palette.subtleText }}>
              Common Problems
            </p>
            <ul className="space-y-3 text-sm" style={{ color: palette.mutedText }}>
              {problems.map((p, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <Minus className="mt-0.5 h-4 w-4 shrink-0 opacity-50" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="space-y-3 rounded-xl border p-6"
            style={{ borderColor: palette.primaryColor, backgroundColor: palette.surfaceColor }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: palette.primaryColor }}>
              The Difference
            </p>
            <ul className="space-y-3 text-sm font-medium">
              {solutions.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════ 4. BENEFITS ══════════════════════════════ */
export function FunnelBenefits({ engine, palette, benefits }) {
  const items = benefits.items || [];

  if (engine === 'maison-editorial-magazine') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2
          className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {benefits.heading}
        </h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, idx) => (
            <div key={idx} className="border-t pt-4" style={{ borderColor: palette.primaryColor }}>
              <span className="font-serif text-xl" style={{ color: palette.primaryColor }}>
                {ROMAN_NUMERALS[idx] || idx + 1}
              </span>
              <h3 className="mt-2 text-base font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (engine === 'organic-apothecary') {
    return (
      <section className="mx-auto max-w-5xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2
            className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
            style={{ fontFamily: palette.headingFontFamily }}
          >
            {benefits.heading}
          </h2>
          <p className="text-sm" style={{ color: palette.mutedText }}>
            {benefits.subheading}
          </p>
        </div>
        <div
          className="mt-7 divide-y rounded-2xl border px-6"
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
                <div className="flex items-center gap-3.5">
                  <IconComp className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                  <h3 className="text-sm font-semibold sm:text-base">{item.title}</h3>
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

  if (engine === 'bento-modern-saas' || engine === 'obsidian-cyber-tech') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <h2
            className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
            style={{ fontFamily: palette.headingFontFamily }}
          >
            {benefits.heading}
          </h2>
          <p className="text-sm" style={{ color: palette.mutedText }}>
            {benefits.subheading}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, idx) => {
            const IconComp = ICON_MAP[item.icon] || CheckCircle2;
            const isHeroTile = idx === 0;
            return (
              <div
                key={idx}
                className={`rounded-2xl border p-6 ${isHeroTile ? 'sm:col-span-2 text-white' : ''}`}
                style={{
                  backgroundColor: isHeroTile ? palette.primaryColor : palette.surfaceColor,
                  borderColor: palette.borderColor,
                }}
              >
                <IconComp
                  className="h-5 w-5"
                  style={{ color: isHeroTile ? '#FFFFFF' : palette.primaryColor }}
                />
                <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
                <p
                  className="mt-1.5 text-xs leading-relaxed sm:text-sm"
                  style={{ color: isHeroTile ? 'rgba(255,255,255,0.85)' : palette.mutedText }}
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

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-2xl">
        <h2
          className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {benefits.heading}
        </h2>
        <p className="mt-1.5 text-sm" style={{ color: palette.mutedText }}>
          {benefits.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, idx) => {
          const IconComp = ICON_MAP[item.icon] || Check;
          return (
            <div
              key={idx}
              className="rounded-xl border p-5"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <IconComp className="h-5 w-5" style={{ color: palette.primaryColor }} />
              <h3 className="mt-3.5 text-sm font-semibold sm:text-base">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
                {item.description}
              </p>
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

  if (engine === 'obsidian-cyber-tech') {
    const current = imgs[activeSlide] || imgs[0];
    return (
      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2
          className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {gallery.heading}
        </h2>
        <div
          className="mt-6 overflow-hidden rounded-2xl border"
          style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
        >
          <img src={current.url} alt={current.caption || 'Gallery'} className="h-[340px] w-full object-cover sm:h-[430px]" />
          {current.caption && (
            <div className="border-t px-5 py-3 text-xs" style={{ borderColor: palette.borderColor, color: palette.mutedText }}>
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
              className="overflow-hidden rounded-xl border transition"
              style={{
                borderColor: activeSlide === i ? palette.primaryColor : palette.borderColor,
                opacity: activeSlide === i ? 1 : 0.6,
              }}
            >
              <img src={img.url} alt={img.caption} className="aspect-[16/9] w-full object-cover" />
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (engine === 'organic-apothecary' || engine === 'bento-modern-saas') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2
          className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {gallery.heading}
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-12">
          <figure
            className="overflow-hidden rounded-2xl border md:col-span-7"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <img src={imgs[0].url} alt={imgs[0].caption} className="h-[300px] w-full object-cover sm:h-[390px]" />
            {imgs[0].caption && (
              <figcaption className="px-5 py-3 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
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
                <img src={img.url} alt={img.caption} className="h-44 w-full object-cover" />
                {img.caption && (
                  <figcaption className="px-4 py-2.5 text-xs" style={{ color: palette.mutedText }}>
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

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2
          className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {gallery.heading}
        </h2>
        <p className="text-sm" style={{ color: palette.mutedText }}>
          {gallery.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-5 sm:grid-cols-3">
        {imgs.map((img, i) => (
          <figure
            key={i}
            className="overflow-hidden rounded-xl border"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <img
              src={img.url}
              alt={img.caption || 'Gallery'}
              className={`${engine === 'maison-editorial-magazine' ? 'aspect-[3/4]' : 'aspect-[4/3]'} w-full object-cover`}
            />
            {img.caption && (
              <figcaption className="px-4 py-3 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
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
export function FunnelComparison({ palette, comparison }) {
  const rows = comparison.rows || [];

  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <h2
        className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}
        style={{ fontFamily: palette.headingFontFamily }}
      >
        {comparison.heading}
      </h2>
      <div
        className="mt-7 overflow-hidden rounded-2xl border"
        style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
      >
        {/* Mobile stacked comparison cards */}
        <div className="divide-y sm:hidden" style={{ borderColor: palette.borderColor }}>
          {rows.map((row, idx) => (
            <div key={idx} className="space-y-2 p-4" style={{ borderColor: palette.borderColor }}>
              <p className="text-sm font-semibold">{row.feature}</p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div
                  className="flex items-start gap-1.5 rounded-xl p-2.5"
                  style={{ backgroundColor: palette.softTint }}
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: palette.primaryColor }} />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: palette.primaryColor }}>
                      {comparison.ourLabel || 'Our Batch'}
                    </p>
                    <p className="mt-0.5 break-words font-semibold">{row.ours}</p>
                  </div>
                </div>
                <div
                  className="rounded-xl border p-2.5"
                  style={{ borderColor: palette.borderColor }}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: palette.subtleText }}>
                    {comparison.otherLabel || 'Others'}
                  </p>
                  <p className="mt-0.5 break-words" style={{ color: palette.subtleText }}>
                    {row.others}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop 12-col table */}
        <div className="hidden sm:block">
          <div
            className="grid grid-cols-12 border-b px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider"
            style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
          >
            <div className="col-span-5" style={{ color: palette.mutedText }}>Standard</div>
            <div className="col-span-4 text-center" style={{ color: palette.primaryColor }}>
              {comparison.ourLabel || 'Our Batch'}
            </div>
            <div className="col-span-3 text-center" style={{ color: palette.subtleText }}>
              {comparison.otherLabel || 'Others'}
            </div>
          </div>
          {rows.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 items-center border-b px-6 py-4 text-sm last:border-none"
              style={{ borderColor: palette.borderColor }}
            >
              <div className="col-span-5 font-medium">{row.feature}</div>
              <div className="col-span-4 flex items-center justify-center gap-1.5 text-center font-semibold">
                <Check className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                <span>{row.ours}</span>
              </div>
              <div className="col-span-3 text-center text-xs" style={{ color: palette.subtleText }}>
                {row.others}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════ 7. TIMELINE ══════════════════════════════ */
export function FunnelTimeline({ engine, palette, timeline }) {
  const steps = timeline.steps || [];

  if (engine === 'clinical-derma-lab' || engine === 'royal-heritage-crest') {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12">
        <div className="max-w-2xl">
          <h2
            className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
            style={{ fontFamily: palette.headingFontFamily }}
          >
            {timeline.heading}
          </h2>
          <p className="mt-1.5 text-sm" style={{ color: palette.mutedText }}>
            {timeline.subheading}
          </p>
        </div>
        <div className="relative mt-8 space-y-5 border-l pl-6" style={{ borderColor: palette.borderColor }}>
          {steps.map((st, idx) => (
            <div
              key={idx}
              className="relative rounded-xl border p-5"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <span
                className="absolute -left-[29px] top-6 h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: palette.primaryColor }}
              />
              <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: palette.primaryColor }}>
                {st.stepLabel}
              </span>
              <h3 className="mt-1.5 text-base font-semibold sm:text-lg">{st.title}</h3>
              <p className="mt-1 text-sm" style={{ color: palette.mutedText }}>
                {st.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-2xl">
        <h2
          className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {timeline.heading}
        </h2>
        <p className="mt-1.5 text-sm" style={{ color: palette.mutedText }}>
          {timeline.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {steps.map((step, idx) => (
          <div
            key={idx}
            className="rounded-xl border p-6"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: palette.primaryColor }}>
              {step.stepLabel}
            </span>
            <h3 className="mt-2 text-base font-semibold sm:text-lg">{step.title}</h3>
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

  if (engine === 'maison-editorial-magazine' && items.length > 0) {
    const featured = items[0];
    return (
      <section id="funnel-reviews" className="mx-auto max-w-5xl px-4 py-12">
        <div
          className="rounded-2xl border p-8 text-center sm:p-12"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <blockquote
            className="mx-auto max-w-3xl font-serif text-xl italic leading-relaxed sm:text-3xl"
            style={{ fontFamily: palette.headingFontFamily }}
          >
            “{featured.comment}”
          </blockquote>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: palette.primaryColor }}>
            {featured.name}{featured.city ? ` — ${featured.city}` : ''}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="funnel-reviews" className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2
          className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {reviews.heading}
        </h2>
        {reviews.ratingSummary && (
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold sm:text-sm" style={{ color: palette.mutedText }}>
            <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
            {reviews.ratingSummary}
          </p>
        )}
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {items.map((rev, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-xl border p-6"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <div>
              <div className="flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: Number(rev.rating || 5) }).map((_, s) => (
                  <Star key={s} className="h-3.5 w-3.5 fill-current" />
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed">“{rev.comment}”</p>
            </div>
            <div className="mt-5 border-t pt-3 text-xs" style={{ borderColor: palette.borderColor }}>
              <p className="font-semibold">{rev.name}</p>
              <p style={{ color: palette.subtleText }}>
                {rev.city ? `${rev.city} · ` : ''}Verified Buyer
              </p>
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

  if (engine === 'orchard-harvest-poster' || engine === 'bento-modern-saas') {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2
          className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
          style={{ fontFamily: palette.headingFontFamily }}
        >
          {faq.heading}
        </h2>
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border p-5"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <h3 className="text-sm font-semibold sm:text-base">{item.question}</h3>
              <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <h2
        className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}
        style={{ fontFamily: palette.headingFontFamily }}
      >
        {faq.heading}
      </h2>
      <div className="mt-7 divide-y border-y" style={{ borderColor: palette.borderColor }}>
        {items.map((item, idx) => {
          const isOpen = openFaqIndex === idx;
          return (
            <div key={idx} style={{ borderColor: palette.borderColor }}>
              <button
                type="button"
                onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-3 py-4 text-left text-sm font-semibold sm:text-base"
              >
                <span>{item.question}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <p className="pb-4 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
                  {item.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
