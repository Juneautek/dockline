import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';

const input =
  'w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(!token);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Choose a password with at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      await api.post('/api/auth/reset', { token, password });
      toast('Password changed. Sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err: any) {
      if (err?.code === 'invalid_token') setExpired(true);
      else setError(friendlyError(err));
      setBusy(false);
    }
  };

  if (expired) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 w-full text-center">
        <h1 className="text-5xl font-display uppercase text-white tracking-tight leading-none mb-4">LINK NOT WORKING</h1>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted leading-relaxed mb-10">
          This reset link has expired or was already used. Reset links last one hour and work once.
        </p>
        <Link to="/forgot-password" className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold hover:bg-white transition-colors inline-block">ASK FOR A NEW LINK</Link>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center p-6 py-16">
      <div className="w-full max-w-md">
        <h1 className="text-5xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-2">NEW PASSWORD</h1>
        <p className="text-maritime font-mono text-xs uppercase tracking-[0.2em] mb-8">Choose one you do not use anywhere else.</p>
        <form onSubmit={submit} className="space-y-5" noValidate>
          <div className="space-y-2">
            <label htmlFor="reset-password" className="block text-white font-mono text-xs uppercase tracking-widest">New password</label>
            <div className="relative">
              <input
                id="reset-password" type={showPassword ? 'text' : 'password'} className={`${input} pr-20`} value={password}
                onChange={(e) => setPassword(e.target.value)} placeholder="AT LEAST 8 CHARACTERS" autoComplete="new-password" maxLength={128} required
              />
              <button
                type="button" onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase tracking-widest text-muted hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="reset-confirm" className="block text-white font-mono text-xs uppercase tracking-widest">Type it again</label>
            <input
              id="reset-confirm" type={showPassword ? 'text' : 'password'} className={input} value={confirm}
              onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" maxLength={128} required
            />
          </div>
          {error && <p role="alert" className="font-mono text-xs leading-relaxed text-red-300 border border-red-500/50 bg-red-500/10 p-3">{error}</p>}
          <button
            type="submit" disabled={busy}
            className="w-full bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
          >
            {busy ? 'SAVING...' : 'CHANGE PASSWORD'}
          </button>
        </form>
      </div>
    </div>
  );
}
