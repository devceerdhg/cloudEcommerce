import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';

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
  const meta = getThemePageMeta(activeTheme);
  const isFashion = activeTheme === 'fashion';
  const isMint = activeTheme === 'mint';
  const isHarvest = activeTheme === 'harvest';
  const isCitrus = activeTheme === 'citrus';
  const isMarketplace = activeTheme === 'marketplace';
  const isOrganic = activeTheme === 'organic';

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
      <h2 className={`mt-1 text-3xl ${meta.headingClass}`}>Create Account</h2>
      <p className="mt-1 text-sm text-ink-muted">{meta.registerTagline}</p>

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

  if (isMint) {
    return (
      <div className="mx-auto max-w-lg overflow-hidden rounded-[34px] border border-[#CBE0D5] bg-white/95 shadow-[0_24px_60px_-28px_rgba(28,91,71,0.3)] backdrop-blur-md">
        <div className="relative h-32 overflow-hidden">
          <img src={meta.registerImage} alt={meta.brandLabel} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#132A22]/85 via-[#1C5B47]/45 to-transparent" />
          <div className="absolute bottom-4 left-7 right-7 text-white">
            <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">
              Member Benefits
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
          src={meta.registerImage}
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
            Member Benefits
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
