import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import { AUTH_REGISTER_IMAGE } from '../../utils/defaultImages';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export function RegisterPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);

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

  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-line bg-white md:grid-cols-12">
      <div className="relative hidden md:col-span-5 md:block">
        <img loading="lazy" decoding="async"
          src={AUTH_REGISTER_IMAGE}
          alt="Maison Rose Collection"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 text-canvas">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-tint">
            Member Benefits
          </p>
          <p className="mt-1 font-serif text-xl font-medium">
            Save favorites &amp; track every order live.
          </p>
        </div>
      </div>

      <div className="p-7 sm:p-10 md:col-span-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
          Join Maison Rose
        </p>
        <h2 className="mt-1 font-serif text-3xl font-semibold text-ink">Create Account</h2>
        <p className="mt-1 text-sm text-ink-muted">Enjoy faster checkout and order tracking.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
              Full Name
            </label>
            <input
              type="text"
              {...register('name')}
              placeholder="Nadia Rahman"
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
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
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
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
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
              Password
            </label>
            <input
              type="password"
              {...register('password')}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
            />
            {errors.password && <p className="mt-1 text-xs text-rose-brand">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-12 w-full rounded-full bg-ink text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand disabled:opacity-60"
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
      </div>
    </div>
  );
}
