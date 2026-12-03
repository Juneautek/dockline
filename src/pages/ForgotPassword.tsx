import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';

const input =
  'w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors';

export default function ForgotPassword() {
  const { mail } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.post('/api/auth/forgot', { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 w-full text-center">
        <MailCheck className="h-10 w-10 text-maritime mx-auto mb-6" />
        <h1 className="text-5xl font-display uppercase text-white tracking-tight leading-none mb-4">CHECK YOUR EMAIL</h1>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted leading-relaxed mb-10">
          If there is an account for {email.trim()}, a reset link is on its way. It works for one hour. Check spam if you do not see it.
        </p>
        <Link to="/login" className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold hover:bg-white transition-colors inline-block">BACK TO SIGN IN</Link>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center p-6 py-16">
      <div className="w-full max-w-md">
        <h1 className="text-5xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-2">FORGOT PASSWORD</h1>
        <p className="text-maritime font-mono text-xs uppercase tracking-[0.2em] mb-8">We will email you a link to choose a new one.</p>

        {!mail.enabled ? (
          <p className="font-mono text-xs leading-relaxed text-amber-200 border border-amber-400/40 bg-amber-400/10 p-4">
            Password reset by email is not set up on this site yet. Please <Link to="/contact?topic=account" className="underline underline-offset-2 hover:text-white">contact us</Link> and we will help you get back in.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-5" noValidate>
            <div className="space-y-2">
              <label htmlFor="forgot-email" className="block text-white font-mono text-xs uppercase tracking-widest">Email</label>
              <input
                id="forgot-email" type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="YOU@EXAMPLE.COM" autoComplete="email" autoCapitalize="none" required
              />
            </div>
            {error && <p role="alert" className="font-mono text-xs leading-relaxed text-red-300 border border-red-500/50 bg-red-500/10 p-3">{error}</p>}
            <button
              type="submit" disabled={busy}
              className="w-full bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
            >
              {busy ? 'SENDING...' : 'SEND RESET LINK'}
            </button>
          </form>
        )}

        <p className="mt-8 font-mono text-[10px] uppercase tracking-widest text-muted">
          Remembered it? <Link to="/login" className="text-maritime underline underline-offset-2 hover:text-white">Sign in</Link>.
        </p>
      </div>
    </div>
  );
}
