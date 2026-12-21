'use client';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';

const AUTH_URL = process.env.NEXT_PUBLIC_AUTH_URL || 'http://localhost:3013';

// The only interactive part of the home page (CSR island inside a static page).
// Logs in through the Authentication Service and keeps the JWT for the API calls.
export default function LoginCard() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`${AUTH_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const m = data?.message;
        throw new Error(Array.isArray(m) ? m.join(', ') : m || `Login failed (${res.status})`);
      }
      login({ id: data.user.id, role: data.user.role, name: data.user.name, token: data.accessToken });
      setPassword('');
    } catch (err: any) {
      setError(err?.message === 'Failed to fetch' ? 'The Authentication Service is not reachable (port 3013).' : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>Log in</h3>
      <p className="muted">Use an account created in the Authentication Service.</p>
      <label className="field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label className="field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {error && <p role="alert" style={{ color: '#C2410C' }}>{error}</p>}
      <button type="submit" disabled={busy} style={{ width: '100%', marginTop: 18 }}>{busy ? 'Logging in...' : user ? 'Switch user' : 'Log in'}</button>
      {user && <p className="muted">Now logged in as <b>{user.role}: {user.name || user.id}</b></p>}
    </form>
  );
}
