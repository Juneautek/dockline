import { useState } from 'react';
import type { FormEvent } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';
import { ReviewForm, Stars } from './Reviews';
import type { Review } from './Reviews';

export interface ToWrite {
  engagementId: string; otherId: string; otherName: string; otherRole: 'captain' | 'crew';
  context: string; startedAt: string; eligibleOn: string; ready: boolean;
}
export interface MyReviews { waitDays: number; editDays: number; toWrite: ToWrite[]; about: Review[]; written: Review[] }

const date = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const label = 'font-mono text-[10px] uppercase tracking-widest';

function ReplyBox({ review, onDone }: { review: Review; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(review.response ?? '');
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try { await api.post(`/api/reviews/${review.id}/response`, { body: text.trim() }); setOpen(false); onDone(); }
    catch (err) { toast(`Couldn't send that. ${friendlyError(err)}`, 'error'); } finally { setBusy(false); }
  };
  const drop = async () => {
    try { await api.del(`/api/reviews/${review.id}/response`); onDone(); } catch (err) { toast(`Couldn't remove that. ${friendlyError(err)}`, 'error'); }
  };

  return (
    <div className="mt-3">
      {review.response && !open && (
        <div className="border-l-2 border-maritime/60 pl-3">
          <div className={`${label} text-muted`}>Your reply • {formatDistanceToNow(new Date(review.responseAt ?? review.createdAt), { addSuffix: true })}</div>
          <p className="font-sans text-sm text-neutral-300 whitespace-pre-wrap break-words">{review.response}</p>
        </div>
      )}
      {!open ? (
        <div className={`flex gap-4 mt-2 ${label}`}>
          <button type="button" onClick={() => setOpen(true)} className="text-maritime hover:text-white underline underline-offset-4">{review.response ? 'Edit reply' : 'Reply'}</button>
          {review.response && <button type="button" onClick={drop} className="text-muted hover:text-white underline underline-offset-4">Remove reply</button>}
        </div>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={3} aria-label="Your reply to this review"
            placeholder="Keep it factual and civil. Your reply shows under the review."
            className="w-full p-3 bg-ink brutal-border text-white placeholder-muted font-sans text-sm outline-none focus:border-maritime resize-none" />
          <div className="flex gap-2">
            <button type="submit" disabled={busy || !text.trim()} className="bg-maritime text-ink px-5 py-2 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white disabled:opacity-50">POST REPLY</button>
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 brutal-border text-muted hover:text-white font-mono text-[10px] uppercase tracking-widest">CANCEL</button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ReviewsPanel({ data, reload }: { data: MyReviews; reload: () => Promise<unknown> | void }) {
  const [writing, setWriting] = useState<ToWrite | null>(null);
  const [editing, setEditing] = useState<Review | null>(null);

  const ready = data.toWrite.filter((t) => t.ready);
  const upcoming = data.toWrite.filter((t) => !t.ready);

  const removeMine = async (r: Review) => {
    if (!window.confirm('Take this review back? It disappears from their profile.')) return;
    try { await api.del(`/api/reviews/${r.id}`); await reload(); } catch (err) { toast(`Couldn't remove that. ${friendlyError(err)}`, 'error'); }
  };

  return (
    <div className="space-y-8">
      <p className="font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed max-w-3xl">
        Reviews are between a captain and a deckhand who were hired through Dockline. You can write one {data.waitDays} days after the hire, once each.
        You can change yours for {data.editDays} days, and anyone you review can reply.
      </p>

      <section>
        <h3 className={`${label} text-maritime mb-3`}>Waiting for your review ({ready.length})</h3>
        {ready.length === 0 ? (
          <div className="bg-ink brutal-border p-6 border-dashed border-muted/50 text-center"><span className={`${label} text-muted`}>NOTHING WAITING</span></div>
        ) : (
          <ul className="space-y-3">
            {ready.map((t) => (
              <li key={t.engagementId} className="bg-ink brutal-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-display text-xl uppercase text-white">{t.otherName} <span className={`${label} text-muted`}>{t.otherRole === 'captain' ? 'captain' : 'deckhand'}</span></div>
                  <div className={`${label} text-muted mt-1`}>{t.context} • hired {date(t.startedAt)}</div>
                </div>
                <button type="button" onClick={() => setWriting(t)} className="bg-maritime text-ink px-5 py-3 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors">WRITE REVIEW</button>
              </li>
            ))}
          </ul>
        )}
        {upcoming.length > 0 && (
          <ul className="space-y-2 mt-3">
            {upcoming.map((t) => (
              <li key={t.engagementId} className={`${label} text-muted bg-ink/60 border border-line px-4 py-3`}>
                You can review {t.otherName} from {date(t.eligibleOn)} ({t.context}).
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className={`${label} text-maritime mb-3`}>About you ({data.about.length})</h3>
        {data.about.length === 0 ? (
          <div className="bg-ink brutal-border p-6 border-dashed border-muted/50 text-center"><span className={`${label} text-muted`}>NO REVIEWS ABOUT YOU YET</span></div>
        ) : (
          <ul className="space-y-3">
            {data.about.map((r) => (
              <li key={r.id} className="bg-ink brutal-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><Stars value={r.rating} /><span className="font-display text-lg uppercase text-white">{r.reviewerName}</span></div>
                  <span className={`${label} text-muted`}>{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</span>
                </div>
                {r.context && <div className={`${label} text-maritime mt-1`}>{r.context}</div>}
                {r.body && <p className="font-sans text-sm text-neutral-300 leading-relaxed mt-2 whitespace-pre-wrap break-words">{r.body}</p>}
                <ReplyBox review={r} onDone={() => reload()} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className={`${label} text-maritime mb-3`}>You wrote ({data.written.length})</h3>
        {data.written.length === 0 ? (
          <div className="bg-ink brutal-border p-6 border-dashed border-muted/50 text-center"><span className={`${label} text-muted`}>YOU HAVE NOT WRITTEN ANY</span></div>
        ) : (
          <ul className="space-y-3">
            {data.written.map((r) => {
              const canEdit = Date.parse(r.editableUntil) > Date.now();
              return (
                <li key={r.id} className="bg-ink brutal-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2"><Stars value={r.rating} /><span className="font-display text-lg uppercase text-white">{r.revieweeName}</span></div>
                    <span className={`${label} text-muted`}>{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</span>
                  </div>
                  {r.context && <div className={`${label} text-maritime mt-1`}>{r.context}</div>}
                  {r.body && <p className="font-sans text-sm text-neutral-300 leading-relaxed mt-2 whitespace-pre-wrap break-words">{r.body}</p>}
                  {r.response && <div className="mt-2 border-l-2 border-maritime/60 pl-3"><div className={`${label} text-muted`}>Reply from {r.revieweeName}</div><p className="font-sans text-sm text-neutral-300 whitespace-pre-wrap break-words">{r.response}</p></div>}
                  <div className={`flex gap-4 mt-2 ${label}`}>
                    {canEdit && <button type="button" onClick={() => setEditing(r)} className="text-maritime hover:text-white underline underline-offset-4">Edit</button>}
                    <button type="button" onClick={() => removeMine(r)} className="text-muted hover:text-white underline underline-offset-4">Take it back</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {writing && (
        <ReviewForm
          title={`Review ${writing.otherName}`} subtitle={writing.context} submitLabel="POST REVIEW" onClose={() => setWriting(null)}
          onSubmit={async (rating, body) => { await api.post('/api/reviews', { engagementId: writing.engagementId, rating, body }); toast('Review posted.'); await reload(); }}
        />
      )}
      {editing && (
        <ReviewForm
          title={`Change your review of ${editing.revieweeName}`} subtitle={editing.context} initial={{ rating: editing.rating, body: editing.body }} submitLabel="SAVE CHANGES" onClose={() => setEditing(null)}
          onSubmit={async (rating, body) => { await api.put(`/api/reviews/${editing.id}`, { rating, body }); toast('Review updated.'); await reload(); }}
        />
      )}
    </div>
  );
}
