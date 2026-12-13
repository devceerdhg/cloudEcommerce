import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import { AUTH_LOGIN_IMAGE } from '../../utils/defaultImages';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setUser = useAuthStore((s) => s.setUser);
  const from = location.state?.from?.pathname || '/account';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    try {
      const data = await authApi.login(values);
      setUser(data.user);
      toast.success('Welcome back');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-line bg-white md:grid-cols-12">
      <div className="relative hidden md:col-span-5 md:block">
        <img loading="lazy" decoding="async"
          src={AUTH_LOGIN_IMAGE}
          alt="Maison Rose Lifestyle"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 text-canvas">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-tint">
            Maison Rose
          </p>
          <p className="mt-1 font-serif text-xl font-medium">
            Quality essentials, fast checkout across Bangladesh.
          </p>
        </div>
      </div>

      <div className="p-7 sm:p-10 md:col-span-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
          Welcome Back
        </p>
        <h2 className="mt-1 font-serif text-3xl font-semibold text-ink">Sign in</h2>
        <p className="mt-1 text-sm text-ink-muted">Access your saved bag and order history.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
              Email
            </label>
            <input
              type="email"
              {...register('email')}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-brand">{errors.email.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
              Password
            </label>
            <input
              type="password"
              {...register('password')}
              placeholder="••••••••"
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
            />
            {errors.password && <p className="mt-1 text-xs text-rose-brand">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-12 w-full rounded-full bg-ink text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          New to Maison Rose?{' '}
          <Link to="/register" className="font-semibold text-rose-brand hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
