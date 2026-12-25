import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { DEFAULT_ROSE_CONFIG } from '../../utils/siteThemeDefaults';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Include both letters and numbers'),
});

export function RegisterPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const def = useAdminMockStore((s) => s.siteThemeConfig?.default) || DEFAULT_ROSE_CONFIG;
  const meta = getThemePageMeta(activeTheme);
  const isRose = activeTheme === 'default';
  const isFashion = activeTheme === 'fashion';
  const isMint = activeTheme === 'mint';
  const isHarvest = activeTheme === 'harvest';
  const isCitrus = activeTheme === 'citrus';
  const isMarketplace = activeTheme === 'marketplace';
  const isOrganic = activeTheme === 'organic';
  const isMegaBazaar = activeTheme === 'megabazaar';
  const isTechMall = activeTheme === 'techmall';
  const isCircuitPro = activeTheme === 'circuitpro';
  const isKasa = activeTheme === 'kasa';
  const isFolio = activeTheme === 'folio';
  const isVelvetMart = activeTheme === 'velvetmart';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values) => {
    try {
      const data = await authApi.register(values);
      setUser(data.user);
      toast.success('Account created');
      navigate('/account', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
  };

  const formContent = (
    <>
      <p className={meta.eyebrowClass}>Join {meta.brandLabel}</p>
      <h2 className={`mt-1 text-3xl ${meta.headingClass}`}>
        {(isRose && def.authRegisterTitle) || 'Create Account'}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        {(isRose && def.authRegisterSubtitle) || meta.registerTagline}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
            Full Name
          </label>
          <input
            type="text"
            {...register('name')}
            placeholder="Nadia Rahman"
            className={`w-full px-4 py-3 text-sm outline-none ${meta.inputClass}`}
          />
          {errors.name && <p className="mt-1 text-xs text-rose-brand">{errors.name.message}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
            Email
          </label>
          <input
            type="email"
            {...register('email')}
            placeholder="you@example.com"
            className={`w-full px-4 py-3 text-sm outline-none ${meta.inputClass}`}
          />
          {errors.email && <p className="mt-1 text-xs text-rose-brand">{errors.email.message}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
            Phone (Optional)
          </label>
          <input
            type="tel"
            {...register('phone')}
            placeholder="017XXXXXXXX"
            className={`w-full px-4 py-3 text-sm outline-none ${meta.inputClass}`}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
            Password
          </label>
          <input
            type="password"
            {...register('password')}
            placeholder="Min 8 chars, letters & numbers"
            className={`w-full px-4 py-3 text-sm outline-none ${meta.inputClass}`}
          />
          {errors.password && <p className="mt-1 text-xs text-rose-brand">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className={`mt-2 h-12 w-full text-xs font-semibold uppercase tracking-[0.14em] transition disabled:opacity-60 ${meta.buttonPrimary}`}
        >
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-rose-brand hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );

  if (isFolio) {
    return (
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-[3px] border border-[#B8863B] bg-[#FBF9F4] shadow-[0_24px_56px_-28px_rgba(20,43,36,0.35)] md:grid-cols-12">
        <div className="folio-plate-frame hidden flex-col justify-between bg-[#1E3F35] p-9 text-[#FBF9F4] md:col-span-5 md:flex">
          <div className="space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#E6C380]">
              Apply for Reader Card
            </span>
            <h3 className="folio-serif text-3xl font-bold leading-tight">
              {meta.brandLabel}
            </h3>
            <p className="text-[13px] leading-relaxed text-[#DFD4BC]">{meta.registerTagline}</p>
          </div>
          <div className="mt-6 overflow-hidden rounded-[2px] border border-[#B8863B]/60 p-1">
            <img loading="lazy" decoding="async" src={meta.registerImage} alt={meta.brandLabel} className="h-44 w-full object-cover" />
          </div>
        </div>
        <div className="bg-[#FBF9F4] p-8 sm:p-10 md:col-span-7">
          {formContent}
        </div>
      </div>
    );
  }

  if (isKasa) {
    return (
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9] shadow-[0_24px_56px_-30px_rgba(42,36,30,0.28)] md:grid-cols-12">
        <div className="hidden bg-[#EFE9DF] p-8 md:col-span-5 md:flex md:flex-col md:justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#B85D3B]">
              {meta.brandLabel}
            </span>
            <h3 className="kasa-serif text-3xl font-light leading-tight text-[#2A241E]">
              {meta.registerTagline}
            </h3>
          </div>
          <div className="kasa-arch mt-6 overflow-hidden border border-[#DDD1C1] bg-white p-1.5">
            <img loading="lazy" decoding="async" src={meta.registerImage} alt={meta.brandLabel} className="kasa-arch h-56 w-full object-cover" />
          </div>
        </div>
        <div className="p-8 sm:p-11 md:col-span-7">
          {formContent}
        </div>
      </div>
    );
  }

  if (isCircuitPro) {
    return (
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-[#EAEAEA] border-t-4 border-t-[#FED700] bg-white shadow-[0_18px_46px_-26px_rgba(51,62,72,0.22)] md:grid-cols-12">
        <div className="relative hidden bg-[#F5F5F5] p-8 md:col-span-5 md:flex md:flex-col md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FED700] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#333E48]">
              {meta.brandLabel}
            </span>
            <h3 className="mt-4 text-2xl font-extrabold leading-snug text-[#333E48]">
              {meta.registerTagline}
            </h3>
            <p className="mt-2 text-xs text-[#6B7680]">
              Create a free account to unlock warranty tracking &amp; welcome savings.
            </p>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white p-2 shadow-xs">
            <img loading="lazy" decoding="async" src={meta.registerImage} alt={meta.brandLabel} className="h-44 w-full rounded-lg object-cover" />
          </div>
        </div>
        <div className="bg-white p-7 sm:p-10 md:col-span-7">
          {formContent}
        </div>
      </div>
    );
  }

  if (isTechMall) {
    return (
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-zinc-800 bg-[#09090B] text-white shadow-2xl md:grid-cols-12">
        <div className="relative hidden md:col-span-5 md:block">
          <img loading="lazy" decoding="async" src={meta.registerImage} alt={meta.brandLabel} className="h-full w-full object-cover opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#09090B]/65 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#00D4FF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00D4FF] cp-led-cyan" />
              {meta.brandLabel}
            </span>
            <p className="font-sans text-xl font-black leading-snug">{meta.registerTagline}</p>
          </div>
        </div>
        <div className="bg-[#09090B]/95 p-7 sm:p-10 md:col-span-7 [&_h2]:text-white [&_label]:text-zinc-300 [&_p.text-ink-muted]:text-zinc-400 [&_input]:border-zinc-700 [&_input]:bg-zinc-900 [&_input]:text-white">
          {formContent}
        </div>
      </div>
    );
  }

  if (isVelvetMart) {
    return (
      <div className="mx-auto max-w-lg overflow-hidden rounded-[32px] border border-indigo-100 bg-white shadow-[0_26px_60px_-28px_rgba(55,48,163,0.32)]">
        <div className="bg-gradient-to-r from-[#312E81] via-[#3730A3] to-[#6366F1] px-7 py-6 text-white">
          <span className="inline-block rounded-full bg-[#D97706] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white">
            Join Prime Free
          </span>
          <p className="mt-2 font-serif text-xl font-bold">{meta.registerTagline}</p>
        </div>
        <div className="p-7 sm:p-9">{formContent}</div>
      </div>
    );
  }

  if (isMegaBazaar) {
    return (
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-lg border-2 border-[#EE4D2D]/20 bg-white shadow-lg md:grid-cols-12">
        <div className="p-7 sm:p-10 md:col-span-7">
          <div className="mb-4 h-1.5 w-16 rounded bg-[#EE4D2D]" />
          {formContent}
        </div>
        <div className="relative hidden bg-gradient-to-br from-[#EE4D2D] to-[#F97316] p-8 text-white md:col-span-5 md:flex md:flex-col md:justify-between">
          <span className="inline-block w-fit rounded bg-[#FDE047] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-900">
            Welcome Voucher
          </span>
          <div>
            <h3 className="text-2xl font-black leading-tight">{meta.registerTagline}</h3>
            <p className="mt-2 text-xs text-white/90">Instant access to Mega Flash Drops &amp; COD tracking.</p>
          </div>
        </div>
      </div>
    );
  }

  if (isMint) {
    return (
      <div className="mx-auto max-w-lg overflow-hidden rounded-[34px] border border-[#CBE0D5] bg-white/95 shadow-[0_24px_60px_-28px_rgba(28,91,71,0.3)] backdrop-blur-md">
        <div className="relative h-32 overflow-hidden">
          <img src={meta.registerImage} alt={meta.brandLabel} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#132A22]/85 via-[#1C5B47]/45 to-transparent" />
          <div className="absolute bottom-4 left-7 right-7 text-white">
            <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">
              {meta.registerBadge || 'Member Benefits'}
            </span>
          </div>
        </div>
        <div className="p-7 sm:p-9">{formContent}</div>
      </div>
    );
  }

  if (isHarvest) {
    return (
      <div className="mx-auto max-w-4xl rounded-[34px] bg-gradient-to-br from-[#F43F5E] via-[#F59E0B] via-50% to-[#059669] p-[3px] shadow-[0_28px_60px_-30px_rgba(13,148,136,0.4)]">
        <div className="grid overflow-hidden rounded-[31px] bg-white md:grid-cols-12">
          <div className="relative hidden md:col-span-5 md:block">
            <img loading="lazy" decoding="async" src={meta.registerImage} alt={meta.brandLabel} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1E1B2E]/88 via-[#0D9488]/30 to-[#F59E0B]/20" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <span className="inline-block rounded-full bg-white/25 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.2em]">
                {meta.brandLabel}
              </span>
              <p className="mt-2 font-serif text-xl font-semibold">{meta.registerTagline}</p>
            </div>
          </div>
          <div className="p-7 sm:p-10 md:col-span-7">{formContent}</div>
        </div>
      </div>
    );
  }

  // Rose Editorial Boutique: 3 selectable custom Auth designs
  if (isRose) {
    const authStyle = def.authLayoutStyle || 'split-editorial';
    const sideBadge = def.authSideBadge || meta.registerBadge || 'Member Benefits';
    const sideTagline = def.authSideTagline || meta.registerTagline;
    const regImg = def.authRegisterImage || meta.registerImage;

    if (authStyle === 'centered-minimal') {
      return (
        <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-line bg-white shadow-[0_18px_48px_-28px_rgba(31,23,26,0.18)]">
          <div className="h-1.5 w-full bg-gradient-to-r from-ink via-rose-brand to-rose-deep" />
          <div className="p-7 sm:p-10">{formContent}</div>
        </div>
      );
    }

    if (authStyle === 'hero-banner') {
      return (
        <div className="mx-auto max-w-lg overflow-hidden rounded-3xl border border-line bg-white shadow-[0_22px_54px_-28px_rgba(31,23,26,0.24)]">
          <div className="relative overflow-hidden bg-gradient-to-br from-ink via-ink to-rose-deep px-7 py-7 text-white sm:px-9">
            {def.authRegisterImage && (
              <img
                loading="lazy"
                decoding="async"
                src={def.authRegisterImage}
                alt={meta.brandLabel}
                className="absolute inset-0 h-full w-full object-cover opacity-25"
              />
            )}
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="relative space-y-1.5">
              <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white backdrop-blur-xs">
                {sideBadge}
              </span>
              <p className="font-serif text-xl font-medium leading-snug text-white">
                {sideTagline}
              </p>
            </div>
          </div>
          <div className="p-7 sm:p-9">{formContent}</div>
        </div>
      );
    }

    return (
      <div className={`mx-auto grid max-w-4xl overflow-hidden md:grid-cols-12 ${meta.cardClass}`}>
        <div className="relative hidden md:col-span-5 md:block">
          <img
            loading="lazy"
            decoding="async"
            src={regImg}
            alt={meta.brandLabel}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/85">
              {sideBadge}
            </p>
            <p className="mt-2 font-serif text-xl font-medium">{sideTagline}</p>
          </div>
        </div>
        <div className="p-7 sm:p-10 md:col-span-7">{formContent}</div>
      </div>
    );
  }

  const overlayClass = isFashion
    ? 'bg-gradient-to-t from-black/90 via-black/40 to-transparent'
    : isOrganic
    ? 'bg-gradient-to-t from-[#122E22]/90 via-[#1B4332]/40 to-transparent'
    : isCitrus
    ? 'bg-gradient-to-t from-[#1F3314]/88 via-[#5F9C3F]/30 to-transparent'
    : isMarketplace
    ? 'bg-gradient-to-t from-slate-950/90 via-slate-900/35 to-transparent'
    : 'bg-gradient-to-t from-ink/80 via-ink/20 to-transparent';

  return (
    <div className={`mx-auto grid max-w-4xl overflow-hidden md:grid-cols-12 ${meta.cardClass}`}>
      <div className={`relative hidden md:col-span-5 md:block ${isMarketplace ? 'order-2' : ''}`}>
        <img
          loading="lazy"
          decoding="async"
          src={(isRose && def.authRegisterImage) || meta.registerImage}
          alt={meta.brandLabel}
          className="h-full w-full object-cover"
        />
        <div className={`absolute inset-0 ${overlayClass}`} />
        <div className="absolute bottom-6 left-6 right-6 text-white">
          <p
            className={`text-[10px] font-bold uppercase tracking-[0.2em] ${
              isCitrus ? 'inline-block rounded-full bg-[#FFE134] px-2.5 py-0.5 text-[#1F3314]' : 'text-white/85'
            }`}
          >
            {meta.registerBadge || 'Member Benefits'}
          </p>
          <p className={`mt-2 text-xl ${isFashion ? 'font-serif font-normal' : isMarketplace ? 'font-sans font-extrabold' : 'font-serif font-medium'}`}>
            {meta.registerTagline}
          </p>
        </div>
      </div>

      <div className={`p-7 sm:p-10 md:col-span-7 ${isMarketplace ? 'order-1' : ''}`}>
        {isCitrus && <div className="mb-5 h-1.5 w-16 rounded-full bg-gradient-to-r from-[#5F9C3F] to-[#F5BD1E]" />}
        {isMarketplace && <div className="mb-5 h-1 w-14 rounded-full bg-rose-brand" />}
        {formContent}
      </div>
    </div>
  );
}
