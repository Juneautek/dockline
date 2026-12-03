import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';

const input =
  'w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors';

const TOPICS = [
  { id: 'general', label: 'General question' },
  { id: 'bug', label: 'Something is broken' },
  { id: 'account', label: 'My account or data' },
] as const;
type Topic = (typeof TOPICS)[number]['id'];

export default function Contact() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const initialTopic = TOPICS.find((t) => t.id === params.get('topic'))?.id ?? 'general';

  const [topic, setTopic] = useState<Topic>(initialTopic);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot: real people never see or fill this
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.post('/api/contact', {
        topic, message: message.trim(), website,
        name: (user?.displayName || name).trim(),
        email: (user?.email || email).trim(),
      });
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
        <CheckCircle className="h-10 w-10 text-maritime mx-auto mb-6" />
        <h1 className="text-5xl font-display uppercase text-white tracking-tight leading-none mb-4">MESSAGE RECEIVED</h1>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted leading-relaxed mb-10">
          Thanks. We will reply to {user?.email || email} as soon as we can.
        </p>
        <Link to="/" className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold hover:bg-white transition-colors inline-block">
          BACK TO HOME
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-16 w-full">
      <h1 className="text-5xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-2">CONTACT</h1>
      <p className="text-maritime font-mono text-xs uppercase tracking-[0.2em] mb-8">Questions, problems, or account requests.</p>

      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="space-y-2">
          <label htmlFor="contact-topic" className="block text-white font-mono text-xs uppercase tracking-widest">What is this about?</label>
          <select id="contact-topic" className={input} value={topic} onChange={(e) => setTopic(e.target.value as Topic)}>
            {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>

        {!user && (
          <>
            <div className="space-y-2">
              <label htmlFor="contact-name" className="block text-white font-mono text-xs uppercase tracking-widest">Your name</label>
              <input id="contact-name" className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" />
            </div>
            <div className="space-y-2">
              <label htmlFor="contact-email" className="block text-white font-mono text-xs uppercase tracking-widest">Email to reply to</label>
              <input id="contact-email" type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" />
            </div>
          </>
        )}
        {user && (
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
            Sending as {user.displayName} • {user.email}
          </p>
        )}

        <div className="space-y-2">
          <label htmlFor="contact-message" className="block text-white font-mono text-xs uppercase tracking-widest">Message</label>
          <textarea
            id="contact-message" className={`${input} min-h-[160px] normal-case tracking-normal font-sans text-sm`}
            value={message} onChange={(e) => setMessage(e.target.value)} maxLength={3000}
            placeholder="Tell us what happened or what you need."
          />
          <div className="text-right font-mono text-[10px] text-muted">{message.length}/3000</div>
        </div>

        {/* Hidden from people; bots that fill every field give themselves away. */}
        <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
          <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
        </div>

        {error && (
          <p role="alert" className="font-mono text-xs leading-relaxed text-red-300 border border-red-500/50 bg-red-500/10 p-3">{error}</p>
        )}

        <button
          type="submit" disabled={busy}
          className="w-full bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
        >
          {busy ? 'SENDING...' : 'SEND MESSAGE'}
        </button>
      </form>

      <p className="mt-8 font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed">
        See what we keep and who sees it on the <Link to="/privacy" className="text-maritime underline underline-offset-2 hover:text-white">Privacy page</Link>.
        To report a post, use the report button on the post in The Loop.
      </p>
    </div>
  );
}
