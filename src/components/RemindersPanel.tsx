import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ExternalLink, FileText, Sprout } from 'lucide-react';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';

export interface UpcomingItem {
  type: 'license' | 'season' | 'announcement';
  title: string; detail: string; date: string | null; daysUntil: number | null;
  urgency: 'overdue' | 'soon' | 'later'; link?: string;
}
export interface LicenseItem { id: string; name: string; state: string; expiresOn: string; note: string; daysLeft: number; urgency: 'overdue' | 'soon' | 'later' }
export interface RemindersData {
  emailOn: boolean; today: string;
  licenses: LicenseItem[];
  watches: { state: string; species: string; available: boolean }[];
  upcoming: UpcomingItem[];
}

// Suggestions only: the dates and requirements are whatever the issuing agency says, and the person types their own.
const SUGGESTIONS = [
  'Commercial crew member licence', 'Commercial fishing permit', 'Vessel registration', 'USCG merchant mariner credential',
  'Medical certificate', 'TWIC card', 'STCW basic safety training', 'AMSEA drill conductor', 'First aid / CPR', 'Vessel safety examination',
];
const label = 'font-mono text-[10px] uppercase tracking-widest';
const tone = { overdue: 'border-red-500/60 bg-red-500/10 text-red-300', soon: 'border-amber-400/60 bg-amber-400/10 text-amber-300', later: 'border-line bg-ink text-neutral-300' } as const;
const when = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// How many items need attention soon (for the badge on the Hub tab).
export const urgentCount = (d: RemindersData | null) => (d ? d.upcoming.filter((u) => u.urgency !== 'later').length : 0);

export default function RemindersPanel({ data, reload }: { data: RemindersData; reload: () => Promise<unknown> | void }) {
  const [editing, setEditing] = useState<LicenseItem | null>(null);
  const [form, setForm] = useState({ name: '', state: '', expiresOn: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [emailOn, setEmailOn] = useState(data.emailOn); // changes at once; the server answer confirms it
  useEffect(() => setEmailOn(data.emailOn), [data.emailOn]);

  const startEdit = (l: LicenseItem | null) => {
    setEditing(l);
    setForm(l ? { name: l.name, state: l.state, expiresOn: l.expiresOn, note: l.note } : { name: '', state: '', expiresOn: '', note: '' });
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) await api.put(`/api/licenses/${editing.id}`, form); else await api.post('/api/licenses', form);
      toast(editing ? 'Updated.' : 'Added. You will be reminded before it expires.');
      startEdit(null);
      await reload();
    } catch (err) { toast(`Couldn't save that. ${friendlyError(err)}`, 'error'); } finally { setBusy(false); }
  };
  const removeLicense = async (l: LicenseItem) => {
    if (!window.confirm(`Stop tracking "${l.name}"?`)) return;
    try { await api.del(`/api/licenses/${l.id}`); await reload(); } catch (err) { toast(`Couldn't remove that. ${friendlyError(err)}`, 'error'); }
  };
  const unwatch = async (state: string, species: string) => {
    try { await api.del(`/api/watches?state=${encodeURIComponent(state)}&species=${encodeURIComponent(species)}`); await reload(); } catch (err) { toast(`Couldn't remove that. ${friendlyError(err)}`, 'error'); }
  };
  const setEmail = async (on: boolean) => {
    setEmailOn(on);
    try { await api.put('/api/reminders/settings', { emailOn: on }); await reload(); } catch (err) { setEmailOn(!on); toast(`Couldn't change that. ${friendlyError(err)}`, 'error'); }
  };

  const field = 'w-full p-3 bg-ink brutal-border text-white placeholder-muted font-mono text-xs outline-none focus:border-maritime transition-colors';

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-ink brutal-border p-4">
        <p className={`${label} text-muted leading-relaxed max-w-2xl`}>
          Reminders use the dates you enter and the season months on the Regulations page. Only some seasons have fixed months. The rest are set by the agency, so for those there is nothing to count down to and you get a link instead.
        </p>
        <label className={`${label} flex items-center gap-3 cursor-pointer text-white shrink-0`}>
          <input type="checkbox" checked={emailOn} onChange={(e) => setEmail(e.target.checked)} className="w-4 h-4 cursor-pointer" />
          Email me reminders
        </label>
      </div>

      <section>
        <h3 className={`${label} text-maritime mb-3`}>Coming up ({data.upcoming.length})</h3>
        {data.upcoming.length === 0 ? (
          <div className="bg-ink brutal-border p-6 border-dashed border-muted/50 text-center">
            <span className={`${label} text-muted`}>NOTHING TRACKED YET. ADD A LICENCE BELOW, OR WATCH A SEASON ON THE <Link to="/regulations" className="text-maritime underline">REGULATIONS</Link> PAGE.</span>
          </div>
        ) : (
          <ul className="space-y-2">
            {data.upcoming.map((u, i) => (
              <li key={i} className={`border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${tone[u.urgency]}`}>
                <div className="flex items-start gap-3 min-w-0">
                  {u.type === 'license' ? <FileText className="h-4 w-4 mt-1 shrink-0" /> : u.type === 'season' ? <Sprout className="h-4 w-4 mt-1 shrink-0" /> : <Bell className="h-4 w-4 mt-1 shrink-0" />}
                  <div className="min-w-0">
                    <div className="font-display text-xl uppercase text-white leading-tight">{u.title}</div>
                    <div className="font-sans text-xs leading-relaxed text-neutral-300 mt-0.5">{u.detail}</div>
                    {u.link && <a href={u.link} target="_blank" rel="noopener noreferrer" className={`${label} text-maritime underline underline-offset-4 inline-flex items-center gap-1 mt-1`}>Agency source <ExternalLink className="h-3 w-3" /></a>}
                  </div>
                </div>
                <div className={`${label} shrink-0 sm:text-right`}>
                  {u.date ? (<><div className="text-white">{when(u.date)}</div><div>{u.type === 'license' ? (u.daysUntil! < 0 ? 'expired' : 'expires') : 'opens'}</div></>) : <div>set by announcement</div>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className={`${label} text-maritime mb-3`}>My licences, permits and certificates ({data.licenses.length})</h3>
        <form onSubmit={save} className="bg-ink brutal-border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 mb-3">
          <div className="md:col-span-5">
            <label htmlFor="lic-name" className={`${label} block text-white mb-1`}>What is it?</label>
            <input id="lic-name" list="lic-suggestions" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Commercial crew member licence" className={field} />
            <datalist id="lic-suggestions">{SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="lic-state" className={`${label} block text-white mb-1`}>State (optional)</label>
            <input id="lic-state" maxLength={40} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Alaska" className={field} />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="lic-date" className={`${label} block text-white mb-1`}>Expires on</label>
            <input id="lic-date" type="date" required value={form.expiresOn} onChange={(e) => setForm({ ...form, expiresOn: e.target.value })} className={field} />
          </div>
          <div className="md:col-span-2 flex items-end gap-2">
            <button type="submit" disabled={busy} className="flex-1 bg-maritime text-ink px-4 py-3 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors disabled:opacity-50">{editing ? 'SAVE' : 'ADD'}</button>
            {editing && <button type="button" onClick={() => startEdit(null)} className="px-3 py-3 brutal-border text-muted hover:text-white font-mono text-[10px] uppercase tracking-widest">CANCEL</button>}
          </div>
          <div className="md:col-span-12">
            <label htmlFor="lic-note" className={`${label} block text-white mb-1`}>Note (optional)</label>
            <input id="lic-note" maxLength={200} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Where you renew it, the number on the card, anything you want to remember" className={field} />
          </div>
        </form>
        {data.licenses.length > 0 && (
          <ul className="space-y-2">
            {data.licenses.map((l) => (
              <li key={l.id} className="bg-ink brutal-border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-display text-lg uppercase text-white">{l.name}{l.state && <span className={`${label} text-muted ml-2`}>{l.state}</span>}</div>
                  <div className={`${label} ${l.urgency === 'overdue' ? 'text-red-300' : l.urgency === 'soon' ? 'text-amber-300' : 'text-muted'} mt-0.5`}>
                    {l.daysLeft < 0 ? `Expired ${when(l.expiresOn)}` : `Expires ${when(l.expiresOn)} (${l.daysLeft} ${l.daysLeft === 1 ? 'day' : 'days'})`}
                  </div>
                  {l.note && <div className="font-sans text-xs text-neutral-400 mt-1">{l.note}</div>}
                </div>
                <div className={`flex gap-4 ${label}`}>
                  <button type="button" onClick={() => startEdit(l)} className="text-maritime hover:text-white underline underline-offset-4">Edit / renewed</button>
                  <button type="button" onClick={() => removeLicense(l)} className="text-muted hover:text-white underline underline-offset-4">Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className={`${label} text-maritime mb-3`}>Seasons I am watching ({data.watches.length})</h3>
        {data.watches.length === 0 ? (
          <p className={`${label} text-muted`}>None yet. Use WATCH on a fishery in <Link to="/regulations" className="text-maritime underline">Regulations</Link>.</p>
        ) : (
          <ul className="space-y-2">
            {data.watches.map((w) => (
              <li key={`${w.state}|${w.species}`} className="bg-ink brutal-border p-3 flex items-center justify-between gap-3">
                <span className="font-display text-lg uppercase text-white">{w.species} <span className={`${label} text-muted ml-1`}>{w.state}</span></span>
                <button type="button" onClick={() => unwatch(w.state, w.species)} className={`${label} text-muted hover:text-white underline underline-offset-4`}>Stop watching</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
