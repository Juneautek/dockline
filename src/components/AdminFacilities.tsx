import { useCallback, useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';

// Admin review of harbor service notes people add on the Map: approve to show it to everyone, reject to drop it,
// and remove an approved one that turns out to be wrong.
interface Entry { id: string; harborId: string; harbor: string; state: string; kind: string; detail: string; place: string | null; status: string; author: string; createdAt: string }

export default function AdminFacilities() {
  const [status, setStatus] = useState<'pending' | 'approved'>('pending');
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [pending, setPending] = useState(0);

  const load = useCallback(() => {
    api.get<{ entries: Entry[]; pendingCount: number }>(`/api/admin/facilities?status=${status}`)
      .then((d) => { setEntries(d.entries); setPending(d.pendingCount); })
      .catch((err) => toast(`Couldn't load harbor notes. ${friendlyError(err)}`, 'error'));
  }, [status]);
  useEffect(() => { setEntries(null); load(); }, [load]);

  const review = async (e: Entry, approve: boolean) => {
    try { await api.post(`/api/admin/facilities/${e.id}/review`, { approve }); toast(approve ? 'Approved.' : 'Rejected.'); load(); }
    catch (err) { toast(`Couldn't do that. ${friendlyError(err)}`, 'error'); }
  };
  const remove = async (e: Entry) => {
    if (!window.confirm(`Remove this note about ${e.harbor}?\n\n${e.detail}`)) return;
    try { await api.del(`/api/facilities/${e.id}`); toast('Removed.'); load(); }
    catch (err) { toast(`Couldn't remove that. ${friendlyError(err)}`, 'error'); }
  };

  const tab = (id: 'pending' | 'approved', label: string) => (
    <button type="button" onClick={() => setStatus(id)} className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest brutal-border ${status === id ? 'bg-maritime text-ink font-bold' : 'text-muted hover:text-white'}`}>{label}</button>
  );

  return (
    <section className="brutal-border bg-surface p-4 mt-6" data-testid="admin-facilities">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-display text-xl uppercase text-white">Harbor service notes{pending > 0 && <span className="ml-2 bg-maritime text-ink font-mono text-[10px] px-1.5 py-0.5 align-middle">{pending} waiting</span>}</h3>
        <div className="flex gap-2">{tab('pending', 'Waiting')}{tab('approved', 'Approved')}</div>
      </div>
      {entries === null ? <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Loading…</p>
        : entries.length === 0 ? <p className="font-mono text-[10px] uppercase tracking-widest text-muted">{status === 'pending' ? 'Nothing waiting for review.' : 'No approved notes yet.'}</p>
        : (
          <div className="divide-y divide-line/60">
            {entries.map((e) => (
              <div key={e.id} className="py-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                <div className="flex-1 min-w-[14rem]">
                  <p className="text-white font-mono text-xs uppercase tracking-widest">{e.harbor}, {e.state} · {e.kind}</p>
                  <p className="text-neutral-300 text-sm">{e.detail}</p>
                  {e.place && <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Place: {e.place}</p>}
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted">by {e.author} · {formatDistanceToNow(new Date(e.createdAt), { addSuffix: true })}</p>
                </div>
                {status === 'pending' ? (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => review(e, true)} className="bg-maritime text-ink px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors">Approve</button>
                    <button type="button" onClick={() => review(e, false)} className="brutal-border text-muted hover:text-red-500 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors">Reject</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => remove(e)} className="brutal-border text-muted hover:text-red-500 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors">Remove</button>
                )}
              </div>
            ))}
          </div>
        )}
    </section>
  );
}
