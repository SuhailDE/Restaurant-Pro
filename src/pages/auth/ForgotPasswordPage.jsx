import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { extractErrorMessage } from '../../services/api.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useToastStore } from '../../store/useOrderStore.js';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const addToast = useToastStore((s) => s.addToast);

  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoHint, setDemoHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      if (data.demoResetToken) {
        setDemoHint(data.demoResetToken);
        setToken(data.demoResetToken);
      }
      addToast(data.message);
      setStep('reset');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to process request'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password: newPassword });
      await checkAuth();
      addToast('Password updated and signed in');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid or expired reset token'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-zinc-200 rounded-2xl p-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#18181B]">
            {step === 'request' ? 'Reset Password' : 'Choose New Password'}
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            {step === 'request'
              ? 'Enter your account email to generate a secure reset token.'
              : 'Enter your reset token and choose a new password.'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {demoHint && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Preview reset token auto-filled: <span className="font-mono break-all">{demoHint}</span>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 text-sm font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] cursor-pointer"
            >
              {loading ? 'Generating...' : 'Send Reset Token'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                Reset Token
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs font-mono border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 text-sm font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] cursor-pointer"
            >
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div className="text-center">
          <Link to="/login" className="text-xs font-semibold text-zinc-500 hover:text-[#18181B]">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
