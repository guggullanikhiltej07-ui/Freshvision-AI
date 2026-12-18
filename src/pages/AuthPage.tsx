import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { extractApiError } from '../services/api.ts';
import { BrandMark } from '../components/BrandMark.tsx';

const HERO_IMAGE = '/src/assets/images/hero_produce_scan_1797615100743.jpg';

export function AuthPage() {
  const { login, register, enterDemo, isBusy } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setForgotNotice(false);

    if (mode === 'register' && name.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        notify('Welcome back to FreshVision AI.', 'success');
      } else {
        await register(name.trim(), email.trim(), password);
        notify('Account created successfully.', 'success');
      }
      navigate('/dashboard');
    } catch (err) {
      setFormError(extractApiError(err, 'Authentication failed. Please check your details.'));
    }
  };

  const handleDemo = async () => {
    setFormError(null);
    try {
      await enterDemo();
      notify('Opened demo inspector workspace with sample records.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setFormError(extractApiError(err, 'Could not start demo workspace.'));
    }
  };

  return (
    <div className="grid min-h-screen bg-[#F8FAF7] lg:grid-cols-12">
      {/* Left visual panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#14532D] p-10 text-white lg:col-span-5 lg:flex">
        <img
          src={HERO_IMAGE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div className="relative z-10">
          <Link to="/" className="inline-flex rounded-lg bg-white px-3 py-1.5">
            <BrandMark />
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">
            Produce quality intelligence with visual proof.
          </h1>
          <p className="text-sm leading-relaxed text-emerald-100">
            Inspect incoming fruit and vegetable shipments, view Grad-CAM activation maps, track freshness trends, and export audit-ready reports.
          </p>
        </div>

        <p className="relative z-10 text-xs text-emerald-200/80">
          FreshVision AI · Agricultural Quality Inspection
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Link to="/">
              <BrandMark />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E2E8E0] bg-white p-7 sm:p-8">
            {/* Segmented Mode Toggle */}
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-[#EDF2EA] p-1" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setFormError(null);
                  setForgotNotice(false);
                }}
                className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                  mode === 'login' ? 'bg-white text-[#1F2937] shadow-sm' : 'text-[#526058] hover:text-[#1F2937]'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setFormError(null);
                  setForgotNotice(false);
                }}
                className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                  mode === 'register' ? 'bg-white text-[#1F2937] shadow-sm' : 'text-[#526058] hover:text-[#1F2937]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F2937]">
              {mode === 'login' ? 'Sign in to your workspace' : 'Create your inspector account'}
            </h2>
            <p className="mt-1 text-sm text-[#526058]">
              {mode === 'login'
                ? 'Enter your credentials to access inspection history and reports.'
                : 'Start tracking produce freshness inspections in seconds.'}
            </p>

            {formError && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {formError}
              </div>
            )}

            {forgotNotice && (
              <div
                role="status"
                className="mt-5 rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] px-3.5 py-2.5 text-xs text-[#4B5A50]"
              >
                Password reset emails are managed by your workspace administrator. You can also explore right away with the demo workspace below.
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-lg border border-[#D4DDD1] bg-white py-2.5 pl-9 pr-3 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#166534]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-[#D4DDD1] bg-white py-2.5 pl-9 pr-3 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#166534]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-lg border border-[#D4DDD1] bg-white py-2.5 pl-9 pr-10 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#166534]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#1F2937]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-confirm" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
                    <input
                      id="auth-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-lg border border-[#D4DDD1] bg-white py-2.5 pl-9 pr-3 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#166534]"
                    />
                  </div>
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-[#4B5A50]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#166534]"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotNotice(true)}
                    className="font-medium text-[#166534] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#166534] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-60"
              >
                <span>{isBusy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-[#64748B]">
              <span className="h-px flex-1 bg-[#E2E8E0]" />
              <span>or</span>
              <span className="h-px flex-1 bg-[#E2E8E0]" />
            </div>

            <button
              type="button"
              onClick={handleDemo}
              disabled={isBusy}
              className="w-full rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] py-2.5 text-xs font-semibold text-[#166534] transition-colors hover:bg-[#EDF2EA] disabled:opacity-60"
            >
              Explore Demo Workspace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
