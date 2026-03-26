import React, { useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User,
  WalletCards,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { AuthUser } from '../types/auth';

interface LoginProps {
  onLoginSuccess: (user: AuthUser) => void;
}

interface LoginResponse {
  user?: AuthUser;
  error?: string;
}

const roleOptions = [
  {
    value: 'project_manager',
    label: 'Project Manager',
    description: 'Track budgets, project status, and delivery progress.',
    icon: BadgeCheck,
  },
  {
    value: 'accountant',
    label: 'Accountant',
    description: 'Handle expenses, payments, and financial reconciliation.',
    icon: WalletCards,
  },
] as const;

export default function Login({ onLoginSuccess }: LoginProps) {
  const [role, setRole] = useState<(typeof roleOptions)[number]['value']>('project_manager');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          username,
          password,
          role,
        }),
      });

      const raw = await response.text();
      let data: LoginResponse = {};
      if (raw) {
        try {
          data = JSON.parse(raw) as LoginResponse;
        } catch {
          data = {};
        }
      }

      if (!response.ok || !data.user) {
        const fallback =
          raw && !raw.trim().startsWith('<') ? raw : `Login failed (HTTP ${response.status}).`;
        throw new Error(data.error || fallback);
      }

      onLoginSuccess(data.user);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unexpected error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(34,197,94,0.16),_transparent_26%),linear-gradient(135deg,_#eef5ff_0%,_#ffffff_46%,_#f3faf5_100%)] p-4 md:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl items-center gap-6 lg:grid-cols-[1.15fr_0.95fr]">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-900 px-7 py-8 text-white shadow-[0_30px_60px_rgba(15,23,42,0.18)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(96,165,250,0.20),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(45,212,191,0.15),_transparent_28%)]" />
          <div className="relative">
            <div className="mb-10 inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-500/90 shadow-[0_18px_38px_rgba(37,99,235,0.28)]">
              <Building2 className="h-8 w-8" />
            </div>

            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-sm font-medium text-blue-100">
              <ShieldCheck className="h-4 w-4" />
              Project team sign-in
            </div>

            <h1 className="max-w-xl text-4xl font-semibold leading-tight">
              Sign into the construction finance workspace built for daily project operations.
            </h1>


            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {roleOptions.map((option) => {
                const Icon = option.icon;
                const selected = role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRole(option.value)}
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
            <h2 className="text-3xl font-semibold text-slate-900">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Sign in with your username and password, then we&apos;ll route you into the right
              workspace for the role you selected.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Selected Role</label>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {roleOptions.find((option) => option.value === role)?.label}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Username</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  placeholder="Enter your username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-11 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  placeholder="Enter your password"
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

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Backend admin login is separate. That screen now stays role-free as requested.
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            Need a user account?{' '}
            <Link to="/register" className="font-semibold text-blue-600 transition hover:text-blue-700">
              Create one here
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
