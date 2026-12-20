import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, Smartphone, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setUser = useAuthStore((s) => s.setUser);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);
  const isFashion = activeTheme === 'fashion';
  const isMint = activeTheme === 'mint';
  const isHarvest = activeTheme === 'harvest';
  const isCitrus = activeTheme === 'citrus';
  const isMarketplace = activeTheme === 'marketplace';
  const isOrganic = activeTheme === 'organic';
  const from = location.state?.from?.pathname || '/account';

  const [mode, setMode] = useState('password'); // 'password' | 'otp'
  const [challengeToken, setChallengeToken] = useState('');
  const [twoFaCode, setTwoFaCode] = useState('');
  const [twoFaLoading, setTwoFaLoading] = useState(false);

  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const completeLogin = (data) => {
    if (data?.requiresTwoFactor && data?.challengeToken) {
      setChallengeToken(data.challengeToken);
      setTwoFaCode('');
      toast('Enter your 2-factor verification code', { icon: '🔐' });
      return;
    }
    setUser(data.user);
    toast.success('Welcome back');
    navigate(from, { replace: true });
  };

  const onSubmitPassword = async (values) => {
    try {
      const data = await authApi.login(values);
      completeLogin(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    }
  };

  const onSubmitTwoFa = async (e) => {
    e.preventDefault();
    if (!twoFaCode.trim()) return;
    setTwoFaLoading(true);
    try {
      const data = await authApi.verifyTwoFactorLogin({
        challengeToken,
        code: twoFaCode.trim(),
      });
      setUser(data.user);
      toast.success('Welcome back');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid verification code');
    } finally {
      setTwoFaLoading(false);
    }
  };

  const onRequestOtp = async (e) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setOtpLoading(true);
    try {
      const res = await authApi.requestPhoneOtp(phone.trim());
      setOtpSent(true);
      toast.success(res.message || 'Verification code sent');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send code');
    } finally {
      setOtpLoading(false);
    }
  };

  const onVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpCode.trim()) return;
    setOtpLoading(true);
    try {
      const data = await authApi.verifyPhoneOtp({ phone: phone.trim(), code: otpCode.trim() });
      completeLogin(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid code');
    } finally {
      setOtpLoading(false);
    }
  };

  const toggleWrapClass = isFashion
    ? 'rounded-none border border-line bg-canvas p-1'
    : isMarketplace
    ? 'rounded-lg border border-line bg-canvas p-1'
    : isCitrus
    ? 'rounded-full border-2 border-[#D6E4C9] bg-[#EFF5E8] p-1'
    : 'rounded-full border border-line bg-canvas p-1';

  const toggleBtnActive = isFashion
    ? 'rounded-none bg-ink text-canvas'
    : isMarketplace
    ? 'rounded-md bg-rose-brand text-white'
    : isOrganic
    ? 'rounded-full bg-[#1B4332] text-white'
    : isMint
    ? 'rounded-full bg-[#1C5B47] text-white'
    : isCitrus
    ? 'rounded-full bg-[#5F9C3F] text-white font-extrabold'
    : isHarvest
    ? 'rounded-full bg-gradient-to-r from-[#059669] via-[#0D9488] to-[#F59E0B] text-white font-bold'
    : 'rounded-full bg-ink text-canvas';

  const formInner = challengeToken ? (
    <div>
      <div className={`inline-flex h-12 w-12 items-center justify-center ${meta.emptyIconClass}`}>
        <ShieldCheck className="h-5 w-5" />
      </div>
      <h2 className={`mt-4 text-3xl ${meta.headingClass}`}>
        Two-Factor Verification
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Enter the 6-digit code from your authenticator app, or one of your backup codes.
      </p>

      <form onSubmit={onSubmitTwoFa} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
            Verification Code
          </label>
          <input
            type="text"
            autoFocus
            value={twoFaCode}
            onChange={(e) => setTwoFaCode(e.target.value)}
            placeholder="123456 or XXXXX-XXXXX"
            className={`w-full px-4 py-3 text-center font-mono text-lg tracking-widest outline-none ${meta.inputClass}`}
          />
        </div>

        <button
          type="submit"
          disabled={twoFaLoading || !twoFaCode.trim()}
          className={`h-12 w-full text-xs font-semibold uppercase tracking-[0.14em] transition disabled:opacity-60 ${meta.buttonPrimary}`}
        >
          {twoFaLoading ? 'Verifying...' : 'Verify & Sign In'}
        </button>

        <button
          type="button"
          onClick={() => {
            setChallengeToken('');
            setTwoFaCode('');
          }}
          className="w-full text-center text-xs font-semibold text-ink-muted hover:text-ink"
        >
          &larr; Back to sign in
        </button>
      </form>
    </div>
  ) : (
    <>
      <p className={meta.eyebrowClass}>
        {meta.brandLabel} · Welcome Back
      </p>
      <h2 className={`mt-1 text-3xl ${meta.headingClass}`}>Sign in</h2>
      <p className="mt-1 text-sm text-ink-muted">Access your saved bag and order history.</p>

      <div className={`mt-5 grid grid-cols-2 gap-1 ${toggleWrapClass}`}>
        <button
          type="button"
          onClick={() => setMode('password')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-semibold transition ${
            mode === 'password' ? toggleBtnActive : 'text-ink-muted hover:text-ink'
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" />
          Email &amp; Password
        </button>
        <button
          type="button"
          onClick={() => setMode('otp')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-semibold transition ${
            mode === 'otp' ? toggleBtnActive : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" />
          Phone OTP
        </button>
      </div>

      {mode === 'password' ? (
        <form onSubmit={handleSubmit(onSubmitPassword)} className="mt-6 space-y-4">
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
            {errors.email && (
              <p className="mt-1 text-xs text-rose-brand">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-rose-brand hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              {...register('password')}
              placeholder="••••••••"
              className={`w-full px-4 py-3 text-sm outline-none ${meta.inputClass}`}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-brand">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`mt-2 h-12 w-full text-xs font-semibold uppercase tracking-[0.14em] transition disabled:opacity-60 ${meta.buttonPrimary}`}
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      ) : (
        <form onSubmit={otpSent ? onVerifyOtp : onRequestOtp} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
              Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              disabled={otpSent}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className={`w-full px-4 py-3 text-sm outline-none disabled:opacity-70 ${meta.inputClass}`}
            />
          </div>

          {otpSent && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                6-Digit Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className={`w-full px-4 py-3 text-center font-mono text-lg tracking-[0.35em] outline-none ${meta.inputClass}`}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={otpLoading || !phone.trim() || (otpSent && otpCode.length !== 6)}
            className={`mt-2 h-12 w-full text-xs font-semibold uppercase tracking-[0.14em] transition disabled:opacity-60 ${meta.buttonPrimary}`}
          >
            {otpLoading
              ? 'Please wait...'
              : otpSent
              ? 'Verify & Sign In'
              : 'Send Login Code'}
          </button>

          {otpSent && (
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode('');
                }}
                className="font-medium text-ink-muted hover:text-ink"
              >
                Change number
              </button>
              <button
                type="button"
                onClick={onRequestOtp}
                className="font-semibold text-rose-brand hover:underline"
              >
                Resend code
              </button>
            </div>
          )}
        </form>
      )}

      <p className="mt-6 text-center text-sm text-ink-muted">
        New to {meta.brandLabel}?{' '}
        <Link to="/register" className="font-semibold text-rose-brand hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );

  // Botanica Mint: Calm centered glass card layout
  if (isMint) {
    return (
      <div className="mx-auto max-w-lg overflow-hidden rounded-[34px] border border-[#CBE0D5] bg-white/95 shadow-[0_24px_60px_-28px_rgba(28,91,71,0.3)] backdrop-blur-md">
        <div className="relative h-36 overflow-hidden">
          <img src={meta.loginImage} alt={meta.brandLabel} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#132A22]/85 via-[#1C5B47]/45 to-transparent" />
          <div className="absolute bottom-4 left-7 right-7 text-white">
            <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] backdrop-blur-xs">
              {meta.brandLabel}
            </span>
            <p className="mt-1 font-serif text-lg font-medium">{meta.tagline}</p>
          </div>
        </div>
        <div className="p-7 sm:p-9">{formInner}</div>
      </div>
    );
  }

  // Mango Berry Harvest: Vibrant multi-stop gradient outer frame
  if (isHarvest) {
    return (
      <div className="mx-auto max-w-4xl rounded-[34px] bg-gradient-to-br from-[#059669] via-[#0D9488] via-55% to-[#F43F5E] p-[3px] shadow-[0_28px_60px_-30px_rgba(244,63,94,0.4)]">
        <div className="grid overflow-hidden rounded-[31px] bg-white md:grid-cols-12">
          <div className="relative hidden md:col-span-5 md:block">
            <img loading="lazy" decoding="async" src={meta.loginImage} alt={meta.brandLabel} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#059669]/90 via-[#0D9488]/35 to-[#F59E0B]/20" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <span className="inline-block rounded-full bg-white/25 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.2em] backdrop-blur-xs">
                {meta.brandLabel}
              </span>
              <p className="mt-2 font-serif text-xl font-semibold drop-shadow-xs">{meta.tagline}</p>
            </div>
          </div>
          <div className="p-7 sm:p-10 md:col-span-7">{formInner}</div>
        </div>
      </div>
    );
  }

  // Standard split layouts (Default, Marketplace, Fashion, Organic, Citrus)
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
          src={meta.loginImage}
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
            {meta.brandLabel}
          </p>
          <p className={`mt-2 text-xl ${isFashion ? 'font-serif font-normal' : isMarketplace ? 'font-sans font-extrabold' : 'font-serif font-medium'}`}>
            {meta.tagline}
          </p>
        </div>
      </div>

      <div className={`p-7 sm:p-10 md:col-span-7 ${isMarketplace ? 'order-1' : ''}`}>
        {isCitrus && <div className="mb-5 h-1.5 w-16 rounded-full bg-gradient-to-r from-[#5F9C3F] to-[#F5BD1E]" />}
        {isMarketplace && <div className="mb-5 h-1 w-14 rounded-full bg-rose-brand" />}
        {formInner}
      </div>
    </div>
  );
}
