import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

interface RegisterResponse {
  message?: string;
  error?: string;
  field_errors?: Record<string, string[]>;
}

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
    <div style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f7fb' }}>
      
      <form onSubmit={handleSubmit} style={{ width: 400, background: 'white', padding: 25, borderRadius: 10, boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
        
        <h2 style={{ marginBottom: 20 }}>Create Account</h2>

        {error && <div style={{ color: 'red', marginBottom: 10 }}>{error}</div>}
        {success && <div style={{ color: 'green', marginBottom: 10 }}>{success}</div>}

        <input placeholder="First Name" value={form.first_name} onChange={(e) => handleChange('first_name', e.target.value)} style={inputStyle} required />
        <input placeholder="Last Name" value={form.last_name} onChange={(e) => handleChange('last_name', e.target.value)} style={inputStyle} required />
        <input placeholder="Username" value={form.username} onChange={(e) => handleChange('username', e.target.value)} style={inputStyle} required />
        <input placeholder="Email" type="email" value={form.email} onChange={(e) => handleChange('email', e.target.value)} style={inputStyle} required />

        {/* ROLE SELECTION */}
        <select value={form.role} onChange={(e) => handleChange('role', e.target.value)} style={inputStyle}>
          <option value="project_manager">Project Manager</option>
          <option value="accountant">Accountant</option>
        </select>

        <input type="password" placeholder="Password" value={form.password1} onChange={(e) => handleChange('password1', e.target.value)} style={inputStyle} required />
        <input type="password" placeholder="Confirm Password" value={form.password2} onChange={(e) => handleChange('password2', e.target.value)} style={inputStyle} required />

        <button type="submit" disabled={loading} style={buttonStyle}>
          {loading ? 'Creating...' : 'Register'}
        </button>

        <p style={{ marginTop: 10, textAlign: 'center' }}>
          Already have an account? <Link to="/">Login</Link>
        </p>

      </form>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px',
  marginBottom: '10px',
  borderRadius: '6px',
  border: '1px solid #ccc',
};

const buttonStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px',
  background: '#1e293b',
  color: 'white',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
};
