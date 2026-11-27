import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useToastStore } from '../../store/useOrderStore.js';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register: signup, isLoading } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const passwordVal = watch('password');

  const onSubmit = async (values) => {
    setFormError('');
    const result = await signup({
      name: values.name,
      email: values.email,
      phone: values.phone,
      address: values.address,
      password: values.password,
    });
    if (!result.success) {
      setFormError(result.message || 'Registration failed');
      return;
    }
    addToast('Account created successfully');
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-zinc-200 rounded-2xl p-8">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-bold text-[#18181B]">Create Account</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Order online, track deliveries in real time, and manage table reservations.
          </p>
        </div>

        {formError && (
          <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">Full Name *</label>
            <input
              type="text"
              {...register('name', { required: 'Full name is required', minLength: 2 })}
              placeholder="Alex Mercer"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
            {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">Email Address *</label>
            <input
              type="email"
              {...register('email', { required: 'Valid email is required' })}
              placeholder="alex@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">Phone Number</label>
            <input
              type="tel"
              {...register('phone')}
              placeholder="+1 (415) 555-0144"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">Delivery Address</label>
            <input
              type="text"
              {...register('address')}
              placeholder="782 Valencia St, San Francisco, CA"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">Password *</label>
            <input
              type="password"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Minimum 6 characters' },
              })}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
              Confirm Password *
            </label>
            <input
              type="password"
              {...register('confirmPassword', {
                required: 'Please confirm password',
                validate: (val) => val === passwordVal || 'Passwords do not match',
              })}
              placeholder="Re-enter password"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
            {errors.confirmPassword && (
              <p className="text-xs text-red-600 mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 text-sm font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isLoading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#EA580C] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
