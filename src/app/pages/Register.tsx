import React, { useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Eye,
  EyeOff,
  Mail,
  ShieldCheck,
  User,
  UserRound,
  WalletCards,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

interface RegisterResponse {
  message?: string;
  error?: string;
  field_errors?: Record<string, string[]>;
}

const roleOptions = [
  {
    value: 'project_manager',
    label: 'Project Manager',
    description: 'Own delivery, budgets, milestones, and project-level coordination.',
    icon: BadgeCheck,
  },
  {
    value: 'accountant',
    label: 'Accountant',
    description: 'Manage expense control, contractor payments, and financial cleanup.',
    icon: WalletCards,
  },
] as const;

export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    role: 'project_manager',
    password1: '',
    password2: '',
  });

  const handleChange = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const parseFieldErrors = (fieldErrors: Record<string, string[]> | undefined) => {
    if (!fieldErrors) {
      return null;
    }

    const errors = Object.entries(fieldErrors).flatMap(([field, messages]) =>
      messages.map((message) => `${field.replace('_', ' ')}: ${message}`)
    );
    return errors.length > 0 ? errors.join(' ') : null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/auth/register/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(form),
      });

      const raw = await response.text();
      let data: RegisterResponse = {};
      if (raw) {
        try {
          data = JSON.parse(raw) as RegisterResponse;
        } catch {
          data = {};
        }
      }

      if (!response.ok) {
        const fallback =
          raw && !raw.trim().startsWith('<')
            ? raw
            : `Registration failed (HTTP ${response.status}).`;
        throw new Error(parseFieldErrors(data.field_errors) || data.error || fallback);
      }

      setSuccess(data.message || 'Account created successfully. Redirecting to login...');
      setTimeout(() => navigate('/login'), 1000);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unexpected error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(34,197,94,0.16),_transparent_26%),linear-gradient(135deg,_#eef5ff_0%,_#ffffff_46%,_#f3faf5_100%)] p-4 md:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl items-center gap-6 lg:grid-cols-[1.05fr_1fr]">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-900 px-7 py-8 text-white shadow-[0_30px_60px_rgba(15,23,42,0.18)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(96,165,250,0.20),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(45,212,191,0.15),_transparent_28%)]" />
          <div className="relative">
            <div className="mb-10 inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-500/90 shadow-[0_18px_38px_rgba(37,99,235,0.28)]">
              <Building2 className="h-8 w-8" />
            </div>

            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-sm font-medium text-blue-100">
              <ShieldCheck className="h-4 w-4" />
              Frontend user onboarding
            </div>

            <h1 className="max-w-xl text-4xl font-semibold leading-tight">
              Create an account for the user-facing construction finance workspace.
            </h1>


            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {roleOptions.map((option) => {
                const Icon = option.icon;
                const selected = form.role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleChange('role', option.value)}
                    className={`rounded-3xl border px-4 py-4 text-left transition ${
                      selected
                        ? 'border-blue-300 bg-blue-400/20 shadow-[0_18px_32px_rgba(59,130,246,0.16)]'
                        : 'border-white/10 bg-white/6 hover:border-white/20 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="mb-3 h-5 w-5 text-blue-200" />
                    <div className="text-sm font-semibold">{option.label}</div>
                    <div className="mt-2 text-xs leading-5 text-slate-300">{option.description}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-slate-200/70 bg-white/92 p-7 shadow-[0_30px_60px_rgba(15,23,42,0.10)] backdrop-blur">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
              <UserRound className="h-4 w-4" />
              Frontend Registration
            </div>
            <h2 className="mt-4 text-3xl font-semibold text-slate-900">Create your account</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Register a project manager or accountant account for the frontend experience. Admin
              accounts are created separately in the backend.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">First Name</label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={form.first_name}
                  onChange={(event) => handleChange('first_name', event.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Last Name</label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={form.last_name}
                  onChange={(event) => handleChange('last_name', event.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Username</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={form.username}
                  onChange={(event) => handleChange('username', event.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => handleChange('email', event.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  required
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">User Type</label>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {roleOptions.find((option) => option.value === form.role)?.label}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password1}
                  onChange={(event) => handleChange('password1', event.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-4 pr-11 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.password2}
                  onChange={(event) => handleChange('password2', event.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-4 pr-11 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Admin accounts are intentionally excluded from public registration. Backend admin access is
              created separately to keep elevated permissions isolated.
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Creating account...' : 'Create Account'}
              </button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-600 transition hover:text-blue-700">
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
