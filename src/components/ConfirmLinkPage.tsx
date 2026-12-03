import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';

// A page that opens from a link in an email, uses its one-time code, and says how that went.
export default function ConfirmLinkPage({ endpoint, working, doneTitle, doneText, failRetry }: {
  endpoint: string;
  working: string;
  doneTitle: string;
  doneText: string;
  failRetry: { label: string; to: string };
}) {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const { refresh } = useAuth();
  const [state, setState] = useState<'working' | 'done' | 'failed'>(token ? 'working' : 'failed');
  const [message, setMessage] = useState(token ? '' : 'This link is missing its code. Open it again from your email.');
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return; // React runs effects twice in development; the link works only once
    started.current = true;
    api.post(endpoint, { token })
      .then(() => { setState('done'); return refresh(); })
      .catch((e) => { setState('failed'); setMessage(friendlyError(e)); });
  }, [token, endpoint, refresh]);

  const button = 'bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold hover:bg-white transition-colors inline-block';
  return (
    <div className="max-w-xl mx-auto px-6 py-24 w-full text-center">
      {state === 'working' && <p className="font-mono text-xs uppercase tracking-[0.2em] text-maritime animate-pulse">{working}</p>}
      {state === 'done' && (
        <>
          <CheckCircle className="h-10 w-10 text-maritime mx-auto mb-6" />
          <h1 className="text-5xl font-display uppercase text-white tracking-tight leading-none mb-4">{doneTitle}</h1>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted leading-relaxed mb-10">{doneText}</p>
          <Link to="/" className={button}>GO TO DOCKLINE</Link>
        </>
      )}
      {state === 'failed' && (
        <>
          <XCircle className="h-10 w-10 text-red-400 mx-auto mb-6" />
          <h1 className="text-5xl font-display uppercase text-white tracking-tight leading-none mb-4">LINK NOT WORKING</h1>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted leading-relaxed mb-10">{message}</p>
          <Link to={failRetry.to} className={button}>{failRetry.label}</Link>
        </>
      )}
    </div>
  );
}
