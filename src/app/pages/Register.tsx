import React, { useState } from 'react';
import {
  BadgeCheck,
  WalletCards,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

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
];

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    role: 'project_manager',
    password1: '',
    password2: '',
  });

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const parseErrors = (errors?: Record<string, string[]>) => {
    if (!errors) return null;
    return Object.entries(errors)
      .map(([field, msgs]) => `${field}: ${msgs.join(', ')}`)
      .join(' ');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch('/accounts/api/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });

      const data: RegisterResponse = await res.json();

      if (!res.ok) {
        throw new Error(
          parseErrors(data.field_errors) ||
          data.error ||
          `Registration failed (${res.status})`
        );
      }

      setSuccess('Account created successfully!');
      setTimeout(() => navigate('/'), 1000);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center p-4">
      <div className="grid lg:grid-cols-2 gap-6 max-w-6xl w-full">

        {/* LEFT PANEL */}
        <div className="bg-slate-900 text-white rounded-3xl p-8">
          <div className="flex items-center gap-2 mb-4 text-blue-300">
            <ShieldCheck className="w-5 h-5" />
            Frontend user onboarding
          </div>

          <h1 className="text-3xl font-semibold mb-8">
            Create an account for the user-facing construction finance workspace.
          </h1>

          <div className="grid grid-cols-2 gap-4">
            {roleOptions.map((role) => {
              const Icon = role.icon;
              const selected = form.role === role.value;

              return (
                <button
                  key={role.value}
                  type="button"
                  onClick={() => handleChange('role', role.value)}
                  className={`p-4 rounded-xl border transition ${
                    selected
                      ? 'bg-blue-500/20 border-blue-400'
                      : 'border-white/20 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-5 h-5 mb-2 text-blue-300" />
                  <div className="font-semibold">{role.label}</div>
                  <div className="text-xs text-slate-300">{role.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT FORM */}
        <div className="bg-white rounded-3xl p-8 shadow-lg">

          <h2 className="text-2xl font-semibold mb-4">Create your account</h2>

          {error && <div className="text-red-500 mb-3">{error}</div>}
          {success && <div className="text-green-500 mb-3">{success}</div>}

          <form onSubmit={handleSubmit} className="grid gap-4">

            <input placeholder="First Name"
              value={form.first_name}
              onChange={(e) => handleChange('first_name', e.target.value)}
              className="input" required />

            <input placeholder="Last Name"
              value={form.last_name}
              onChange={(e) => handleChange('last_name', e.target.value)}
              className="input" required />

            <input placeholder="Username"
              value={form.username}
              onChange={(e) => handleChange('username', e.target.value)}
              className="input" required />

            <input type="email" placeholder="Email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              className="input" required />

            <input type="password" placeholder="Password"
              value={form.password1}
              onChange={(e) => handleChange('password1', e.target.value)}
              className="input" required />

            <input type="password" placeholder="Confirm Password"
              value={form.password2}
              onChange={(e) => handleChange('password2', e.target.value)}
              className="input" required />

            <button type="submit" disabled={loading} className="bg-slate-900 text-white py-3 rounded-xl">
              {loading ? 'Creating...' : 'Create Account'}
            </button>

          </form>

          <p className="mt-4 text-center text-sm">
            Already have an account? <Link to="/">Login</Link>
          </p>
        </div>

      </div>
    </div>
  );
}
