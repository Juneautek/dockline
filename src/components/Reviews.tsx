import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ShieldCheck, Star, X } from 'lucide-react';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';
import { useAuth } from '../AuthContext';
import { requestSignIn } from '../lib/session';

// Reviews between a captain and a deckhand who were really matched (an application marked hired, or an offer accepted).
// The server enforces who may write one and when; these pieces show them and collect them.

export interface Review {
  id: string;
  rating: number;
  body: string;
  context: string;
  reviewerId: string;
  reviewerName: string;
  reviewerRole: 'captain' | 'crew';
  revieweeId: string;
  revieweeName: string;
  response: string | null;
  responseAt: string | null;
  createdAt: string;
  updatedAt: string;
  editableUntil: string;
}

export function Stars({ value, className = 'h-3.5 w-3.5' }: { value: number; className?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${className} ${n <= Math.round(value) ? 'fill-maritime text-maritime' : 'text-muted/50'}`} aria-hidden="true" />
      ))}
    </span>
  );
}

// "★ 4.8 (12 REVIEWS)" that opens the reviews, or NEW when there are none yet. Example listings have no real reviews.
export function RatingLink({ rating, count, userId, name, example = false }: { rating: number; count: number; userId?: string; name: string; example?: boolean }) {
  const [open, setOpen] = useState(false);
  if (example || !userId || !count) return <span className="text-maritime">{example ? `★ ${rating}` : 'NEW'}{example && count ? ` (${count} REVIEWS)` : ''}</span>;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-maritime hover:text-white underline underline-offset-4 decoration-dotted">
        ★ {rating} ({count} {count === 1 ? 'REVIEW' : 'REVIEWS'})
      </button>
      {open && <ReviewsModal userId={userId} name={name} onClose={() => setOpen(false)} />}
    </>
  );
}

interface Public {
  profile: { id: string; name: string; role: 'captain' | 'crew'; approvedCaptain: boolean; memberSince: string; matches: number };
  summary: { count: number; average: number | null; distribution: Record<string, number> };
  reviews: Review[];
}

export function ReviewsModal({ userId, name, onClose }: { userId: string; name: string; onClose: () => void }) {
  const { user, role } = useAuth();
  const [data, setData] = useState<Public | null>(null);
  const [failed, setFailed] = useState(false);

  const load = () => api.get<Public>(`/api/users/${userId}/reviews`).then(setData).catch(() => setFailed(true));
  useEffect(() => { load(); }, [userId]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const report = async (r: Review) => {
    if (!user) { requestSignIn(); return; }
    const reason = window.prompt('What is wrong with this review? (optional)') ?? null;
    if (reason === null) return;
    try { await api.post(`/api/reviews/${r.id}/report`, { reason }); toast('Thanks. The admins will take a look.'); }
    catch (e) { toast(`Couldn't send that report. ${friendlyError(e)}`, 'error'); }
  };
  const remove = async (r: Review) => {
    if (!window.confirm('Remove this review? Its author is told it was removed.')) return;
    try { await api.del(`/api/reviews/${r.id}`); await load(); } catch (e) { toast(`Couldn't remove that. ${friendlyError(e)}`, 'error'); }
  };

  const s = data?.summary;
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label={`Reviews of ${name}`} onClick={onClose}>
      <div className="bg-surface brutal-border max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-maritime">Reviews</div>
            <h2 className="text-3xl font-display uppercase text-white leading-none">{name}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-muted hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        {failed && <p className="font-mono text-xs uppercase tracking-widest text-muted">Reviews could not be loaded.</p>}
        {!data && !failed && <div className="h-24 bg-white/5 animate-pulse" />}

        {data && s && (
          <>
            <div className="flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-widest">
              {data.profile.approvedCaptain && <span className="inline-flex items-center gap-1 border border-emerald-400/50 text-emerald-300 px-2 py-0.5"><ShieldCheck className="h-3 w-3" /> Captain approved by Dockline</span>}
              <span className="border border-line text-neutral-300 px-2 py-0.5">{data.profile.role === 'captain' ? 'Captain' : 'Deckhand'}</span>
              <span className="border border-line text-neutral-300 px-2 py-0.5">{data.profile.matches} {data.profile.matches === 1 ? 'hire' : 'hires'} through Dockline</span>
              <span className="border border-line text-neutral-300 px-2 py-0.5">Member for {formatDistanceToNow(new Date(data.profile.memberSince))}</span>
            </div>

            {s.count > 0 ? (
              <div className="flex items-center gap-5 border border-line bg-ink p-3">
                <div className="text-center">
                  <div className="font-display text-5xl text-white leading-none">{s.average?.toFixed(1)}</div>
                  <Stars value={s.average ?? 0} />
                  <div className="font-mono text-[9px] uppercase tracking-widest text-muted mt-1">{s.count} {s.count === 1 ? 'review' : 'reviews'}</div>
                </div>
                <div className="flex-1 space-y-1" aria-hidden="true">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <div key={n} className="flex items-center gap-2 font-mono text-[9px] text-muted">
                      <span className="w-3">{n}</span>
                      <div className="flex-1 h-1.5 bg-white/10"><div className="h-full bg-maritime" style={{ width: `${(s.distribution[n] / s.count) * 100}%` }} /></div>
                      <span className="w-5 text-right">{s.distribution[n]}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="font-mono text-[11px] uppercase tracking-widest text-muted leading-relaxed">No reviews yet. Reviews come only from people who were hired or who hired this person through Dockline, a week after the match.</p>
            )}

            <ul className="space-y-3">
              {data.reviews.map((r) => (
                <li key={r.id} className="border border-line bg-ink p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2"><Stars value={r.rating} /><span className="font-display text-lg uppercase text-white">{r.reviewerName}</span>
                      <span className="font-mono text-[9px] uppercase tracking-widest text-muted">{r.reviewerRole === 'captain' ? 'captain' : 'deckhand'}</span></div>
                    <span className="font-mono text-[9px] uppercase tracking-widest text-muted">{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</span>
                  </div>
                  {r.context && <div className="font-mono text-[9px] uppercase tracking-widest text-maritime mt-1">{r.context}</div>}
                  {r.body && <p className="font-sans text-sm text-neutral-300 leading-relaxed mt-2 whitespace-pre-wrap break-words">{r.body}</p>}
                  {r.response && (
                    <div className="mt-2 border-l-2 border-maritime/60 pl-3">
                      <div className="font-mono text-[9px] uppercase tracking-widest text-muted">Reply from {r.revieweeName}</div>
                      <p className="font-sans text-sm text-neutral-300 whitespace-pre-wrap break-words">{r.response}</p>
                    </div>
                  )}
                  <div className="mt-2 flex gap-4 font-mono text-[9px] uppercase tracking-widest">
                    {user && user.id !== r.reviewerId && <button onClick={() => report(r)} className="text-muted hover:text-white underline underline-offset-4">Report</button>}
                    {role === 'admin' && <button onClick={() => remove(r)} className="text-red-400 hover:text-red-300 underline underline-offset-4">Remove</button>}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

// Star picker plus an optional few words, for writing or changing a review.
export function ReviewForm({ title, subtitle, initial, submitLabel, onSubmit, onClose }: {
  title: string; subtitle?: string; initial?: { rating: number; body: string }; submitLabel: string;
  onSubmit: (rating: number, body: string) => Promise<void>; onClose: () => void;
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [body, setBody] = useState(initial?.body ?? '');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) { toast('Choose a star rating first.', 'error'); return; }
    setBusy(true);
    try { await onSubmit(rating, body.trim()); onClose(); } catch (err) { toast(friendlyError(err), 'error'); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <form onSubmit={submit} className="bg-surface brutal-border max-w-lg w-full p-5 sm:p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-3xl font-display uppercase text-white leading-none">{title}</h2>
            {subtitle && <p className="font-mono text-[10px] uppercase tracking-widest text-maritime mt-2">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-muted hover:text-white"><X className="h-5 w-5" /></button>
        </div>
        <fieldset>
          <legend className="font-mono text-xs uppercase tracking-widest text-white mb-2">Rating</legend>
          <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} onClick={() => setRating(n)} className="p-1">
                <Star className={`h-8 w-8 ${n <= rating ? 'fill-maritime text-maritime' : 'text-muted/50 hover:text-maritime'}`} />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <label htmlFor="review-body" className="block font-mono text-xs uppercase tracking-widest text-white">What was it like? (optional)</label>
          <textarea id="review-body" rows={5} maxLength={1500} value={body} onChange={(e) => setBody(e.target.value)}
            placeholder="Pay and share, safety, how the trip ran. Stick to what happened."
            className="w-full p-3 bg-ink brutal-border text-white placeholder-muted font-sans text-sm outline-none focus:border-maritime resize-none" />
          <div className="text-right font-mono text-[10px] text-muted">{body.length}/1500</div>
        </div>
        <p className="font-mono text-[9px] uppercase tracking-widest text-muted leading-relaxed">Your name shows with the review. The other person can reply once. You can change it for 30 days.</p>
        <button type="submit" disabled={busy} className="w-full bg-maritime text-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] font-bold hover:bg-white transition-colors disabled:opacity-50">
          {busy ? 'SAVING...' : submitLabel}
        </button>
      </form>
    </div>
  );
}
