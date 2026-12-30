import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { isLocalDevSandbox } from '../../lib/firebase';
import { BrandMark } from '../../components/common/BrandMark';
import { updateSeo } from '../../lib/seo';

export function AdminLoginPage() {
  const { user, login, loading } = useAuth();
  const { store } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    updateSeo({
      title: `Admin Login — ${store.profile.name}`,
      description: 'Store owner admin sign-in portal.',
    });
  }, [store.profile.name]);

  if (!loading && user) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isLocalDevSandbox) {
      setSubmitting(true);
      try {
        await login('demo@pharmacy.local', 'Demo@1234');
        navigate(from, { replace: true });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter both your admin email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid email or password. Please check your credentials.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait a few minutes before trying again.');
      } else if (code === 'auth/network-request-failed') {
        setError('Network error. Please check your internet connection.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-900 px-4 py-10">
      {/* Subtle Ambient Store Backdrop */}
      <img
        src="/images/hero-pharmacy.jpg"
        alt=""
        aria-hidden="true"
        className="animate-ken-burns absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-slate-900/75 via-teal-950/65 to-slate-900/80 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <div className="animate-hero-up relative z-10 w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="rounded-2xl bg-white p-1.5 shadow-lg">
            <BrandMark logoUrl={store.profile.logoUrl} storeName={store.profile.name} size="lg" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-white">Admin Panel Login</h1>
          <p className="mt-1 text-sm text-teal-100">{store.profile.name}</p>
        </div>

        <div className="glass-surface rounded-3xl border border-white/80 p-6 shadow-2xl sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-sm font-semibold text-slate-800">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@yourpharmacy.com"
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none sm:min-h-11 sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-semibold text-slate-800">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="min-h-12 w-full rounded-xl border border-slate-300 py-2 pr-11 pl-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none sm:min-h-11 sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-brand flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold shadow-xs"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Signing in...' : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to public website
          </Link>
        </div>
      </div>
    </div>
  );
}
