import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AutoRickshawIllustration, BrandLogo, COLORS } from '../components/BrandGraphics';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    studentId: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};

    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Full name must be at least 2 characters';
    }
    if (!form.studentId.trim()) {
      next.studentId = 'Student ID is required';
    }
    if (!form.email.trim()) {
      next.email = 'College email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address';
    }
    if (!form.phone.trim()) {
      next.phone = 'Phone number is required';
    } else if (!/^[0-9+\-\s()]{7,20}$/.test(form.phone.trim())) {
      next.phone = 'Enter a valid phone number';
    }
    if (!form.password || form.password.length < 6) {
      next.password = 'Password must be at least 6 characters';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match';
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
      await register({
        name: form.name.trim(),
        studentId: form.studentId.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setApiError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      <div
        className="lg:col-span-5 p-8 sm:p-12 flex flex-col justify-between text-white"
        style={{ backgroundColor: COLORS.deepIndigo }}
      >
        <BrandLogo darkText={false} />

        <div className="my-8">
          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-extrabold text-[#1A1A1A] mb-4 border-2 border-[#1A1A1A]"
            style={{ backgroundColor: COLORS.warmYellow }}
          >
            100% Campus Verified
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight mb-4">
            Hop In With Your Batchmates.
          </h1>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed mb-6">
            One account unlocks instant ride discovery, real-time fare splitting, and live seat
            coordination across your campus gates.
          </p>
          <AutoRickshawIllustration className="w-full max-w-sm mx-auto h-auto" variant="hero" />
        </div>

        <p className="text-xs text-white/65 border-t border-white/15 pt-4">
          Your phone number stays private and is never shared publicly on ride listings.
        </p>
      </div>

      <div className="lg:col-span-7 bg-white flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-xl">
          <div className="mb-6">
            <span
              className="inline-block px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wider mb-2 border border-[#1A1A1A]"
              style={{ backgroundColor: COLORS.pastelPink }}
            >
              Student Onboarding
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">
              Create Student Account
            </h2>
          </div>

          {apiError && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-[#F4C3D4] border-2 border-[#1A1A1A] text-xs font-bold flex items-center gap-2 text-[#1A1A1A]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-xs font-extrabold uppercase mb-1.5">
                Full Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
              {errors.name && <p className="text-xs font-bold text-red-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="studentId" className="block text-xs font-extrabold uppercase mb-1.5">
                Student ID
              </label>
              <input
                id="studentId"
                name="studentId"
                type="text"
                value={form.studentId}
                onChange={handleChange}
                placeholder="CS2024001"
                className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold uppercase focus:bg-white focus:outline-none"
              />
              {errors.studentId && (
                <p className="text-xs font-bold text-red-600 mt-1">{errors.studentId}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-extrabold uppercase mb-1.5">
                College Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="aarav@college.edu"
                className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
              {errors.email && (
                <p className="text-xs font-bold text-red-600 mt-1">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="block text-xs font-extrabold uppercase mb-1.5">
                Phone Number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="9876543210"
                className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
              {errors.phone && (
                <p className="text-xs font-bold text-red-600 mt-1">{errors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-extrabold uppercase mb-1.5">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min. 6 characters"
                className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
              {errors.password && (
                <p className="text-xs font-bold text-red-600 mt-1">{errors.password}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-extrabold uppercase mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="text-xs font-bold text-red-600 mt-1">{errors.confirmPassword}</p>
              )}
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: COLORS.neonLime }}
                className="w-full py-4 rounded-xl font-extrabold text-sm text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <span>Register</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-[#C5C2B8] flex items-center justify-between text-xs">
            <span className="text-[#1A1A1A]/75">Already have a student account?</span>
            <Link to="/login" className="font-extrabold text-[#7C5CFC] hover:underline">
              Sign In Instead →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
