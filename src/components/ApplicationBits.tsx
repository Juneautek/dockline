import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';

const BADGE: Record<string, { label: string; cls: string }> = {
  new: { label: 'NEW', cls: 'border-white/30 text-white' },
  shortlisted: { label: 'SHORTLISTED', cls: 'border-maritime text-maritime' },
  hired: { label: 'HIRED', cls: 'border-emerald-400 text-emerald-300' },
  accepted: { label: 'ACCEPTED', cls: 'border-emerald-400 text-emerald-300' },
  declined: { label: 'DECLINED', cls: 'border-red-400/60 text-red-300' },
};

// `waiting` is how the person who SENT something sees "new": nothing has happened yet.
export function StatusBadge({ status, waiting = false }: { status: string; waiting?: boolean }) {
  const b = status === 'new' && waiting ? { label: 'WAITING FOR A REPLY', cls: 'border-white/30 text-muted' } : BADGE[status] ?? BADGE.new;
  return <span className={`inline-block border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest font-bold ${b.cls}`}>{b.label}</span>;
}

// The buttons the person an application or offer was sent to uses to answer it.
export function DecisionButtons({ type, status, onChange }: { type: string; status: string; onChange: (status: string) => void }) {
  const options = type === 'job_application'
    ? [['shortlisted', 'SHORTLIST'], ['hired', 'HIRE'], ['declined', 'DECLINE']]
    : [['accepted', 'ACCEPT'], ['declined', 'DECLINE']];
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Decision">
      {options.map(([value, label]) => (
        <button
          key={value} type="button" disabled={status === value} onClick={() => onChange(value)}
          className={`px-4 py-2 font-mono text-[10px] uppercase tracking-widest font-bold brutal-border transition-colors disabled:cursor-default ${
            status === value ? 'bg-maritime text-ink' : value === 'declined' ? 'bg-ink text-muted hover:text-red-400' : 'bg-surface text-white hover:bg-white hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
      {status !== 'new' && (
        <button type="button" onClick={() => onChange('new')} className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted hover:text-white underline underline-offset-4">
          UNDO
        </button>
      )}
    </div>
  );
}

interface Reply { id: string; fromName: string; body: string; createdAt: string; mine: boolean }

// The conversation under one application or offer. Opens collapsed; loading it marks the replies as read.
export function ReplyThread({ messageId, count, unread, onSeen }: { messageId: string; count: number; unread: number; onSeen?: () => void }) {
  const [open, setOpen] = useState(false);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api.get<{ replies: Reply[] }>(`/api/messages/${messageId}/replies`)
      .then((d) => { if (!cancelled) { setReplies(d.replies); setLoaded(true); if (unread) onSeen?.(); } })
      .catch((e) => toast(friendlyError(e), 'error'));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, messageId]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const { reply } = await api.post<{ reply: Reply }>(`/api/messages/${messageId}/replies`, { body: text.trim() });
      setReplies((r) => [...r, reply]);
      setText('');
    } catch (err) {
      toast(`Couldn't send that. ${friendlyError(err)}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4">
      <button
        type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="font-mono text-[10px] uppercase tracking-widest text-maritime hover:text-white underline underline-offset-4"
      >
        {open ? 'HIDE CONVERSATION' : count ? `CONVERSATION (${count})` : 'REPLY'}
        {!open && unread > 0 && <span className="ml-2 bg-maritime text-ink px-1.5 py-0.5 no-underline">{unread} NEW</span>}
      </button>
      {open && (
        <div className="mt-3 space-y-3">
          {!loaded ? (
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">LOADING...</p>
          ) : replies.map((r) => (
            <div key={r.id} className={`p-3 brutal-border max-w-[85%] ${r.mine ? 'ml-auto bg-maritime/10' : 'bg-surface/60'}`}>
              <div className="font-mono text-[9px] uppercase tracking-widest text-muted mb-1">
                {r.mine ? 'YOU' : r.fromName} • {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
              </div>
              <p className="text-neutral-200 font-sans text-sm whitespace-pre-wrap break-words">{r.body}</p>
            </div>
          ))}
          <form onSubmit={send} className="flex gap-2">
            <input
              value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} aria-label="Your reply"
              placeholder="Write a reply..."
              className="flex-1 min-w-0 p-3 bg-ink brutal-border text-white placeholder-muted font-sans text-sm outline-none focus:border-maritime"
            />
            <button type="submit" disabled={busy || !text.trim()} className="bg-maritime text-ink px-5 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white disabled:opacity-50">
              SEND
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export const JOB_STATUS_LABEL: Record<string, string> = { open: 'OPEN', filled: 'FILLED', closed: 'CLOSED', expired: 'EXPIRED' };
