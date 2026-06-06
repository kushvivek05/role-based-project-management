import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api } from '../api';
import { demoCredentials, friendlyError, roleLabels } from '../utils';

export function Login({ onLogin }) {
  const [form, setForm] = useState({ email: demoCredentials.admin, password: 'password' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await api.post('/login', form);
      localStorage.setItem('pm_token', data.token);
      localStorage.setItem('pm_user', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(friendlyError(err.message));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-art">
        <div className="brand-mark">
          <ShieldCheck size={32} />
        </div>
        <p className="eyebrow">Secure delivery operations</p>
        <h1>Project control with clean role boundaries.</h1>
        <p className="auth-copy">
          Manage projects, assign work, review logs, track deadlines, and keep every role focused on the right work.
        </p>
        <div className="auth-metrics">
          <span><strong>RBAC</strong> enforced</span>
          <span><strong>48h</strong> reminders</span>
          <span><strong>Audit</strong> ready</span>
        </div>
      </section>

      <section className="auth-panel">
        <form onSubmit={submit} className="login-card">
          <div>
            <p className="eyebrow">Welcome back</p>
            <h2>Sign in to your account</h2>
          </div>

          <div>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              required
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Enter your password"
              required
            />
          </div>

          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem' }}>Try demo roles:</p>
            <div className="role-pills">
              {Object.entries(demoCredentials).map(([role, email]) => (
                <button
                  key={role}
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setForm({ email, password: 'password' })}
                >
                  {roleLabels[role]}
                </button>
              ))}
            </div>
          </div>

          {error && <div className="error-box" style={{ padding: '0.75rem', marginBottom: '1rem', borderRadius: '0.625rem', fontSize: '0.875rem' }}>{error}</div>}

          <button className="btn btn-primary" disabled={loading} type="submit" style={{ width: '100%' }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}
