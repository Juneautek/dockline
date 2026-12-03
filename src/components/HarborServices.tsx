import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Harbor } from '../data';
import { useAuth } from '../AuthContext';
import { api } from '../lib/api';
import { requestSignIn } from '../lib/session';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';
import { facilityMapsUrl } from '../lib/maps';

interface Data {
  kinds: { id: string; label: string }[];
  entries: { id: string; kind: string; detail: string; place: string | null; createdAt: string }[];
  confirmations: Record<string, { count: number; last: string }>;
  mine: { id: string; kind: string; detail: string; status: string; createdAt: string }[];
  myConfirmed: string[];
}

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

// A harbor's services: the built-in listing, plus what people on the water have added (after an admin approves it).
// Every item can be confirmed ("still there"), and the card shows how many people did and when last.
export default function HarborServices({ harbor }: { harbor: Harbor }) {
  const { user } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [kind, setKind] = useState('fuel');
  const [detail, setDetail] = useState('');
  const [place, setPlace] = useState('');
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    api.get<Data>(`/api/harbors/${harbor.id}/facilities`).then(setData).catch(() => {});
  }, [harbor.id]);
  useEffect(() => { setData(null); setAdding(false); load(); }, [load, user?.id]);

  const confirm = async (key: string) => {
    if (!user) { requestSignIn(); return; }
    try {
      const d = await api.post<{ count: number; last: string }>(`/api/harbors/${harbor.id}/facilities/confirm`, { key });
      setData((p) => p && ({ ...p, confirmations: { ...p.confirmations, [key]: { count: d.count, last: d.last } }, myConfirmed: p.myConfirmed.includes(key) ? p.myConfirmed : [...p.myConfirmed, key] }));
      toast('Thanks. Confirmed.');
    } catch (err) { toast(`Couldn't confirm that. ${friendlyError(err)}`, 'error'); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { requestSignIn(); return; }
    setSaving(true);
    try {
      const d = await api.post<{ alreadyListed?: boolean; entry?: { status: string } }>(`/api/harbors/${harbor.id}/facilities`, { kind, detail, place: place.trim() || undefined });
      toast(d.alreadyListed ? 'That is already listed, so we counted it as a confirmation.' : d.entry?.status === 'approved' ? 'Added.' : 'Thanks. An admin will look at it before it shows to everyone.');
      setDetail(''); setPlace(''); setAdding(false); load();
    } catch (err) { toast(`Couldn't add that. ${friendlyError(err)}`, 'error'); }
    finally { setSaving(false); }
  };

  const withdraw = async (id: string) => {
    try { await api.del(`/api/facilities/${id}`); load(); }
    catch (err) { toast(`Couldn't remove that. ${friendlyError(err)}`, 'error'); }
  };

  const kinds = data?.kinds ?? [];
  const builtIn = (k: string) => ((harbor.facilities as Record<string, string[] | undefined> | undefined)?.[k] ?? []);
  const rows = kinds.map((k) => ({
    ...k,
    items: [
      ...builtIn(k.id).map((t) => ({ key: `s:${k.id}:${t}`, text: t, community: false, place: null as string | null })),
      ...(data?.entries ?? []).filter((e) => e.kind === k.id).map((e) => ({ key: `c:${e.id}`, text: e.detail, community: true, place: e.place })),
    ],
  })).filter((r) => r.items.length > 0);
  // Before the community data arrives, show the built-in listing so the card is never empty.
  const fallback = data ? [] : (['fuel', 'ice', 'repair', 'haulOut', 'other'] as const).filter((k) => builtIn(k).length > 0);
  const fieldCls = 'bg-ink brutal-border text-white p-2 font-mono text-xs outline-none focus:border-maritime min-w-0';

  return (
    <div>
      {data && rows.length === 0 && (
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed">No services are listed for this harbor yet. If you have been here, add what you know. Otherwise call the harbormaster.</p>
      )}
      {!data && fallback.length > 0 && <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Loading community notes…</p>}
      <div className="flex flex-col divide-y divide-line/60">
        {rows.map((row) => (
          <div key={row.id} className="py-2 first:pt-0 flex gap-3">
            <div className="w-16 shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted pt-1">{row.label}</div>
            <div className="flex flex-wrap gap-1.5">
              {row.items.map((it) => {
                const c = data?.confirmations[it.key];
                const mine = data?.myConfirmed.includes(it.key);
                return (
                  <span key={it.key} className={`inline-flex items-stretch border ${it.community ? 'border-dashed border-maritime/60' : 'border-line'} bg-ink`}>
                    <a
                      href={facilityMapsUrl(harbor, row.id, it.text, { place: it.place, builtIn: !it.community })}
                      target="_blank" rel="noopener noreferrer"
                      title={it.place ? `Find ${it.place} on Google Maps` : `Find ${row.label.toLowerCase()} near ${harbor.name} on Google Maps`}
                      className="text-white hover:text-ink hover:bg-white font-mono text-[10px] uppercase px-2 py-0.5 tracking-widest transition-colors"
                    >{it.text} <span aria-hidden="true">↗</span><span className="sr-only"> (opens Google Maps)</span></a>
                    <button type="button" onClick={() => confirm(it.key)}
                      aria-label={`Confirm ${it.text} is still there${c ? `. Confirmed by ${c.count}, last ${day(c.last)}` : ''}`}
                      title={c ? `Confirmed by ${c.count} ${c.count === 1 ? 'person' : 'people'}, last ${day(c.last)}.${mine ? ' You confirmed it.' : ' Click to confirm it is still there.'}` : 'Click to confirm it is still there.'}
                      className={`inline-flex items-center gap-0.5 px-1.5 border-l ${it.community ? 'border-maritime/40' : 'border-line'} font-mono text-[10px] transition-colors ${mine ? 'text-maritime' : 'text-muted hover:text-white'}`}>
                      <Check className="w-3 h-3" aria-hidden="true" />{c ? c.count : ''}
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {data && rows.length > 0 && (
        <p className="font-mono text-[9px] uppercase tracking-widest text-muted leading-relaxed mt-2 border-t border-line/60 pt-2">
          Tap an item to find it on Google Maps around {harbor.name}. Dashed = added by people on the water and approved by an admin. The check shows how many people confirmed an item is still there; hover for the last date. Not verified by Dockline.
        </p>
      )}

      {data && data.mine.length > 0 && (
        <div className="mt-2 border-t border-line/60 pt-2 space-y-1">
          {data.mine.map((m) => (
            <div key={m.id} className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted">
              <span className="text-amber-300">{m.status === 'pending' ? 'Waiting for review' : m.status}</span>
              <span className="text-white truncate">{data.kinds.find((k) => k.id === m.kind)?.label}: {m.detail}</span>
              <button type="button" onClick={() => withdraw(m.id)} aria-label={`Withdraw ${m.detail}`} className="ml-auto hover:text-white"><X className="w-3.5 h-3.5" aria-hidden="true" /></button>
            </div>
          ))}
        </div>
      )}

      {data && (adding ? (
        <form onSubmit={submit} className="mt-2 border-t border-line/60 pt-2 flex flex-wrap gap-2 items-end">
          <div>
            <label htmlFor="hs-kind" className="block font-mono text-[10px] uppercase tracking-widest text-muted mb-1">Service</label>
            <select id="hs-kind" value={kind} onChange={(e) => setKind(e.target.value)} className={fieldCls}>
              {kinds.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[10rem]">
            <label htmlFor="hs-detail" className="block font-mono text-[10px] uppercase tracking-widest text-muted mb-1">What and where</label>
            <input id="hs-detail" value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={140} placeholder="Diesel at the city dock, 7 to 5" className={`${fieldCls} w-full`} />
          </div>
          <div className="basis-full sm:basis-auto sm:min-w-[12rem]">
            <label htmlFor="hs-place" className="block font-mono text-[10px] uppercase tracking-widest text-muted mb-1">Place name (optional)</label>
            <input id="hs-place" value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} placeholder="Name as on Google Maps" className={`${fieldCls} w-full`} />
          </div>
          <button type="submit" disabled={saving || detail.trim().length < 3} className="bg-maritime text-ink px-3 py-2 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white disabled:opacity-50 transition-colors">{saving ? 'Sending…' : 'Submit'}</button>
          <button type="button" onClick={() => setAdding(false)} className="text-muted hover:text-white font-mono text-[10px] uppercase tracking-widest py-2">Cancel</button>
        </form>
      ) : (
        <button type="button" onClick={() => (user ? setAdding(true) : requestSignIn())} className="mt-2 font-mono text-[10px] uppercase tracking-widest text-maritime hover:text-white transition-colors">+ Add a service you know about</button>
      ))}
    </div>
  );
}
