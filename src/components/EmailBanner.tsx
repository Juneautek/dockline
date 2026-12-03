import { useState } from 'react';
import { MailWarning } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';

// Shown to signed-in people whose email address isn't confirmed yet, with a way to get a fresh link.
export default function EmailBanner() {
  const { user, mail, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  if (!user || user.emailVerified || !mail.enabled) return null;

  const resend = async () => {
    setBusy(true);
    try {
      const res = await api.post<{ alreadyVerified?: boolean }>('/api/auth/verify/send');
      if (res.alreadyVerified) await refresh();
      else { setSent(true); toast(`We sent a link to ${user.email}.`); }
    } catch (e) {
      toast(friendlyError(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="status" className="bg-amber-400/10 border-b border-amber-400/40 px-6 py-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center">
      <MailWarning className="h-4 w-4 text-amber-300 shrink-0" />
      <span className="font-mono text-[10px] uppercase tracking-widest text-amber-200 leading-relaxed">
        {sent
          ? `Check ${user.email} for your confirmation link.`
          : mail.verificationRequired
            ? 'Confirm your email to post, apply and message.'
            : 'Please confirm your email address.'}
      </span>
      {!sent && (
        <button
          onClick={resend} disabled={busy}
          className="font-mono text-[10px] uppercase tracking-widest text-white underline underline-offset-4 hover:text-maritime disabled:opacity-50"
        >
          {busy ? 'SENDING...' : 'SEND ME THE LINK'}
        </button>
      )}
    </div>
  );
}
