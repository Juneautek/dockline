import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../AuthContext';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';

const input =
  'w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs tracking-widest outline-none focus:border-maritime transition-colors';

// Change the sign-in email. Needs the current password, and the new address must confirm before it takes over.
export default function ChangeEmailCard() {
  const { user, mail } = useAuth();
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');
  if (!user) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.post('/api/auth/email/change', { newEmail: newEmail.trim(), password });
      setSentTo(newEmail.trim());
      setNewEmail('');
      setPassword('');
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-ink brutal-border p-5" aria-labelledby="change-email-title">
      <h2 id="change-email-title" className="text-2xl font-display uppercase text-white mb-1">EMAIL ADDRESS</h2>
      <p className="font-mono text-xs tracking-widest text-muted mb-6 break-all">
        Currently <span className="text-white">{user.email}</span>
        {mail.enabled && (user.emailVerified ? <span className="text-maritime"> • confirmed</span> : <span className="text-amber-300"> • not confirmed yet</span>)}
      </p>

      {!mail.enabled ? (
        <p className="font-mono text-xs leading-relaxed text-amber-200 border border-amber-400/40 bg-amber-400/10 p-4">
          Changing your email needs email to be set up on this site, and it is not yet. Please contact the site owner to change it.
        </p>
      ) : sentTo ? (
        <p role="status" className="font-mono text-xs leading-relaxed text-maritime border border-maritime/40 bg-maritime/10 p-4">
          We sent a link to {sentTo}. Your email changes when you open it (it works for one hour). Until then you sign in with {user.email}.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <label htmlFor="new-email" className="block text-white font-mono text-xs uppercase tracking-widest">New email</label>
            <input
              id="new-email" type="email" className={input} value={newEmail} onChange={(e) => setNewEmail(e.target.value)}
              autoComplete="email" autoCapitalize="none" required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="new-email-password" className="block text-white font-mono text-xs uppercase tracking-widest">Your password</label>
            <input
              id="new-email-password" type="password" className={input} value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password" maxLength={128} required
            />
          </div>
          {error && <p role="alert" className="font-mono text-xs leading-relaxed text-red-300 border border-red-500/50 bg-red-500/10 p-3">{error}</p>}
          <button
            type="submit" disabled={busy || !newEmail || !password}
            className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
          >
            {busy ? 'SENDING...' : 'SEND CONFIRMATION LINK'}
          </button>
        </form>
      )}
    </section>
  );
}
