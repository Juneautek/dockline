import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { friendlyError } from '../lib/errors';

const input =
  'w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors';

export default function Login() {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const mode: 'signin' | 'signup' = params.get('mode') === 'signup' ? 'signup' : 'signin';
  const rawNext = params.get('next') || '/';
  // Only ever return to a page on this site.
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, next, navigate]);

  const switchMode = (m: 'signin' | 'signup') => {
    setError('');
    const p = new URLSearchParams(params);
    if (m === 'signup') p.set('mode', 'signup'); else p.delete('mode');
    setParams(p, { replace: true });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'signup') await signUp(name.trim(), email.trim(), password);
      else await signIn(email.trim(), password);
    } catch (err) {
      setError(friendlyError(err));
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 py-16">
      <div className="w-full max-w-md">
        <h1 className="text-5xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-2">
          {mode === 'signup' ? 'JOIN DOCKLINE' : 'WELCOME ABOARD'}
        </h1>
        <p className="text-maritime font-mono text-xs uppercase tracking-[0.2em] mb-8">
          {mode === 'signup' ? 'Create your account. It takes a minute.' : 'Sign in to your account.'}
        </p>

        <div className="grid grid-cols-2 mb-6 brutal-border">
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`py-3 font-mono text-[10px] uppercase tracking-widest font-bold transition-colors ${
                mode === m ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'
              }`}
            >
              {m === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-5" noValidate>
          {mode === 'signup' && (
            <div className="space-y-2">
              <label htmlFor="login-name" className="block text-white font-mono text-xs uppercase tracking-widest">Your name</label>
              <input
                id="login-name" className={input} value={name} onChange={(e) => setName(e.target.value)}
                placeholder="E.G. JOHN DOE" autoComplete="name" maxLength={100} required
              />
            </div>
          )}
          <div className="space-y-2">
            <label htmlFor="login-email" className="block text-white font-mono text-xs uppercase tracking-widest">Email</label>
            <input
              id="login-email" type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="YOU@EXAMPLE.COM" autoComplete="email" autoCapitalize="none" required
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <label htmlFor="login-password" className="block text-white font-mono text-xs uppercase tracking-widest">Password</label>
              {mode === 'signin' && (
                <Link to="/forgot-password" className="font-mono text-[10px] uppercase tracking-widest text-maritime underline underline-offset-2 hover:text-white">Forgot it?</Link>
              )}
            </div>
            <div className="relative">
              <input
                id="login-password" type={showPassword ? 'text' : 'password'} className={`${input} pr-20`} value={password}
                onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'AT LEAST 8 CHARACTERS' : 'YOUR PASSWORD'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} maxLength={128} required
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

          {error && (
            <p role="alert" className="font-mono text-xs leading-relaxed text-red-300 border border-red-500/50 bg-red-500/10 p-3">
              {error}
            </p>
          )}

          <button
            type="submit" disabled={busy}
            className="w-full bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
          >
            {busy ? 'ONE MOMENT...' : mode === 'signup' ? 'CREATE ACCOUNT' : 'SIGN IN'}
          </button>
        </form>

        <p className="mt-8 font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed">
          {mode === 'signup' ? (
            <>Captain? Create your account first, then <Link to="/register-captain" className="text-maritime underline underline-offset-2 hover:text-white">apply as a captain</Link> to post jobs.</>
          ) : (
            <>New to Dockline? <button type="button" onClick={() => switchMode('signup')} className="text-maritime underline underline-offset-2 hover:text-white">Create an account</button>.</>
          )}
        </p>
      </div>
    </div>
  );
}
