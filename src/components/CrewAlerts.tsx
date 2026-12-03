import { useCallback, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { api } from '../lib/api';
import { requestSignIn } from '../lib/session';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';

export interface CrewFilters { keyword: string; harborId: string; role: string; travel: boolean }
interface Alert { id: string; keyword: string; harborId: string; role: string; travel: boolean; email: boolean; label: string; newCount: number }

// A captain's saved searches for the Crew page. Saving the current filters turns them into an alert: a new crew profile
// that matches is emailed (switchable per alert), and this bar counts matches posted since the captain last opened it.
export default function CrewAlerts({ signedIn, filters, onApply }: { signedIn: boolean; filters: CrewFilters; onApply: (f: CrewFilters) => void }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [max, setMax] = useState(10);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.get<{ alerts: Alert[]; max: number }>('/api/crew-alerts').then((d) => { setAlerts(d.alerts); setMax(d.max); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!signedIn) { setAlerts([]); setOpen(false); return; }
    load();
  }, [signedIn, load]);

  const hasFilter = !!(filters.keyword.trim() || filters.harborId || filters.role || filters.travel);
  const totalNew = alerts.reduce((n, a) => n + a.newCount, 0);
  const replace = (a: Alert) => setAlerts((prev) => prev.map((x) => (x.id === a.id ? a : x)));

  const save = async () => {
    if (!signedIn) { requestSignIn(); return; }
    if (!hasFilter) { toast('Pick a keyword, harbor, role or willing to travel first, then save the search.'); return; }
    setSaving(true);
    try {
      const { alert } = await api.post<{ alert: Alert }>('/api/crew-alerts', { ...filters, keyword: filters.keyword.trim() });
      const existed = alerts.some((a) => a.id === alert.id);
      setAlerts((prev) => (existed ? prev : [...prev, alert]));
      setOpen(true);
      toast(existed ? 'You already have an alert for this search.' : `Alert saved. We'll email you when a crew profile matches: ${alert.label}.`);
    } catch (err) {
      toast(`Couldn't save the alert. ${friendlyError(err)}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const apply = (a: Alert) => {
    onApply({ keyword: a.keyword, harborId: a.harborId || 'all', role: a.role || 'all', travel: a.travel });
    if (a.newCount > 0) api.put<{ alert: Alert }>(`/api/crew-alerts/${a.id}`, { seen: true }).then((d) => replace(d.alert)).catch(() => {});
  };
  const toggleEmail = async (a: Alert) => {
    replace({ ...a, email: !a.email });
    try { replace((await api.put<{ alert: Alert }>(`/api/crew-alerts/${a.id}`, { email: !a.email })).alert); }
    catch (err) { replace(a); toast(`Couldn't change that. ${friendlyError(err)}`, 'error'); }
  };
  const remove = async (a: Alert) => {
    const before = alerts;
    setAlerts((prev) => prev.filter((x) => x.id !== a.id));
    try { await api.del(`/api/crew-alerts/${a.id}`); }
    catch (err) { setAlerts(before); toast(`Couldn't delete the alert. ${friendlyError(err)}`, 'error'); }
  };

  const btn = 'font-mono text-[10px] uppercase tracking-widest transition-colors';
  return (
    <div className="flex-1 min-w-[16rem]" data-testid="crew-alerts">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <button type="button" onClick={save} disabled={saving} className={`${btn} inline-flex items-center gap-1.5 text-maritime hover:text-white disabled:opacity-50`}>
          <Bell className="w-3.5 h-3.5" aria-hidden="true" /> {saving ? 'Saving…' : 'Save this search & alert me'}
        </button>
        {signedIn && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`${btn} text-muted hover:text-white`}>
            My alerts ({alerts.length}){totalNew > 0 && <span className="ml-2 bg-maritime text-ink font-bold px-1.5 py-0.5">{totalNew} new</span>}
          </button>
        )}
      </div>
      {signedIn && open && (
        <div className="brutal-border bg-surface mt-2">
          {alerts.length === 0 ? (
            <p className="p-3 font-mono text-[10px] uppercase tracking-widest text-muted">No alerts yet. Set the filters above, then save the search.</p>
          ) : alerts.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 brutal-border-b last:border-b-0">
              <button type="button" onClick={() => apply(a)} title="Show this search" className={`${btn} text-white hover:text-maritime text-left flex-1 min-w-[12rem]`}>
                {a.label}{a.newCount > 0 && <span className="ml-2 bg-maritime text-ink font-bold px-1.5 py-0.5">{a.newCount} new</span>}
              </button>
              <label className={`${btn} text-muted flex items-center gap-1.5 cursor-pointer`}>
                <input type="checkbox" checked={a.email} onChange={() => toggleEmail(a)} className="accent-[#7dd3fc]" /> Email me
              </label>
              <button type="button" onClick={() => remove(a)} aria-label={`Delete alert: ${a.label}`} className="text-muted hover:text-white"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
          ))}
          {alerts.length > 0 && <p className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted">{alerts.length} of {max} alerts. Emails go to the address on your account and only say who matched.</p>}
        </div>
      )}
    </div>
  );
}
