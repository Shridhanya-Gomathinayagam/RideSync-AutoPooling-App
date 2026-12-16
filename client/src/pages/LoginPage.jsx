import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AutoRickshawIllustration, BrandLogo, COLORS } from '../components/BrandGraphics';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.email.trim()) {
      next.email = 'College email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address';
    }

    if (!form.password) {
      next.password = 'Password is required';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setApiError('');
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setApiError(err.response?.data?.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      <div
        className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-between text-white relative overflow-hidden"
        style={{ backgroundColor: COLORS.deepIndigo }}
      >
        <div className="relative z-10">
          <BrandLogo darkText={false} />
        </div>

        <div className="my-10 relative z-10">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold text-[#1A1A1A] mb-6 border-2 border-[#1A1A1A]"
            style={{ backgroundColor: COLORS.neonLime }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Built Exclusively for College Campuses
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] mb-5">
            Split the Meter,{' '}
            <span style={{ color: COLORS.neonLime }}>Own the Commute.</span>
          </h1>
          <p className="text-base sm:text-lg text-white/80 max-w-lg leading-relaxed">
            Heading to the railway station, airport, or weekend hangout? Match with verified campus
            peers going your way and split the auto fare.
          </p>

          <div className="mt-8 flex justify-center lg:justify-start">
            <AutoRickshawIllustration className="w-full max-w-md h-auto" variant="hero" />
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-4 pt-6 border-t border-white/15 text-xs text-white/80">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <ShieldCheck className="w-4 h-4 text-[#D6F56B]" />
            Verified Student IDs Only
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Wallet className="w-4 h-4 text-[#FFE866]" />
            Fair Per-Person Split
          </span>
        </div>
      </div>

      <div className="lg:col-span-6 bg-white flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <span
              className="inline-block px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wider mb-3 border border-[#1A1A1A]"
              style={{ backgroundColor: COLORS.skyBlue }}
            >
              Student Sign In
            </span>
            <h2 className="text-3xl font-extrabold text-[#1A1A1A]">Sign in to RideSync</h2>
            <p className="text-sm text-[#1A1A1A]/70 mt-1.5">
              Sign in with your college email to find or publish auto pools.
            </p>
          </div>

          {apiError && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-2xl bg-[#F4C3D4] border-2 border-[#1A1A1A] flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-[#1A1A1A] shrink-0 mt-0.5" />
              <div className="text-xs font-bold text-[#1A1A1A]">{apiError}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A] mb-2"
              >
                College Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="student@college.edu"
                className={`w-full px-4 py-3.5 rounded-xl bg-[#F6F6F8] border-2 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:bg-white transition ${
                  errors.email ? 'border-red-600' : 'border-[#1A1A1A]'
                }`}
              />
              {errors.email && (
                <p className="mt-1.5 text-xs font-bold text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A] mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className={`w-full px-4 py-3.5 pr-12 rounded-xl bg-[#F6F6F8] border-2 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:bg-white transition ${
                    errors.password ? 'border-red-600' : 'border-[#1A1A1A]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle visibility"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#1A1A1A]/60 hover:text-[#1A1A1A] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs font-bold text-red-600">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: COLORS.neonLime }}
              className="w-full py-4 rounded-xl font-extrabold text-sm text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#1A1A1A] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#C5C2B8] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-[#1A1A1A]/75 font-medium">New to RideSync?</span>
            <Link to="/register" className="font-extrabold text-[#7C5CFC] hover:underline">
              Create Student Account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
