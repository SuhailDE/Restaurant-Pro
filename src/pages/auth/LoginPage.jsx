import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useToastStore } from '../../store/useOrderStore.js';

const DEMO_ACCOUNTS = [
  { role: 'Customer', email: 'alex.mercer@example.com' },
  { role: 'Kitchen Staff', email: 'chef.marco@restaurantpro.com' },
  { role: 'Admin', email: 'admin@restaurantpro.com' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  const redirectTo = location.state?.from;

  const onSubmit = async (values) => {
    setFormError('');
    const result = await login(values);
    if (!result.success) {
      setFormError(result.message || 'Sign in failed');
      return;
    }

    addToast(`Welcome back, ${result.user.name}`);
    if (redirectTo) {
      navigate(redirectTo, { replace: true });
      return;
    }
    if (result.user.role === 'admin') navigate('/admin', { replace: true });
    else if (result.user.role === 'kitchen') navigate('/kitchen', { replace: true });
    else navigate('/dashboard', { replace: true });
  };

  const fillDemo = (email) => {
    setValue('email', email);
    setValue('password', 'RestaurantPro#2026');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-zinc-200 rounded-2xl p-8">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-bold text-[#18181B]">Sign In</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Access your orders, table reservations, or staff workspace.
          </p>
        </div>

        {formError && (
          <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              {...register('email', { required: 'Email is required' })}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
            {errors.email && (
              <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#18181B]">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#EA580C] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              {...register('password', { required: 'Password is required' })}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
            {errors.password && (
              <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 text-sm font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isLoading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-600">
          New to RestaurantPro?{' '}
          <Link to="/register" className="font-semibold text-[#EA580C] hover:underline">
            Create an account
          </Link>
        </p>

        {/* Quick Demo Access for Evaluation */}
        <div className="mt-7 pt-6 border-t border-zinc-200">
          <p className="text-xs font-semibold text-zinc-500 mb-2.5">
            Demo Credentials (Dev Preview)
          </p>
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs bg-[#FAFAF9] hover:bg-zinc-100 border border-zinc-200 rounded-lg transition-colors cursor-pointer"
              >
                <span className="font-semibold text-[#18181B]">{acc.role}</span>
                <span className="font-mono text-zinc-500 truncate ml-2">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
