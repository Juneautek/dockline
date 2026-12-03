import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Printer, Download, RotateCcw, X } from 'lucide-react';
import { money, parseMoney, parseNumber, settle } from '../lib/settlement';
import type { Method } from '../lib/settlement';

interface Line { id: string; label: string; amount: string }
interface Member { id: string; name: string; role: string; shares: string; charges: string }
interface Form {
  trip: string; boat: string; date: string; gross: string; expenses: Line[];
  method: Method; boatPct: string; boatShares: string; skipperPct: string; crew: Member[];
}

const STORAGE_KEY = 'dockline_settlement';
let counter = 0;
const uid = () => `r${Date.now().toString(36)}${counter++}`;
const EXPENSE_PRESETS = ['Fuel', 'Bait', 'Groceries', 'Ice', 'Gear & supplies', 'Fees & taxes', 'Other'];

const fresh = (): Form => ({
  trip: '', boat: '', date: '', gross: '',
  expenses: ['Fuel', 'Bait', 'Groceries'].map((label) => ({ id: uid(), label, amount: '' })),
  method: 'percent', boatPct: '50', boatShares: '1', skipperPct: '',
  crew: [1, 2, 3].map(() => ({ id: uid(), name: '', role: '', shares: '1', charges: '' })),
});

function load(): Form {
  try {
    const f = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (f && Array.isArray(f.expenses) && Array.isArray(f.crew) && (f.method === 'percent' || f.method === 'shares')) return f as Form;
  } catch { /* private window or bad data: start fresh */ }
  return fresh();
}

const fieldCls = 'w-full bg-ink brutal-border text-white p-2 font-mono text-sm outline-none focus:border-maritime placeholder-muted min-w-0';
const labelCls = 'block text-white font-mono text-[10px] uppercase tracking-widest mb-1';
const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export default function Settlement() {
  const [f, setF] = useState<Form>(load);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(f)); } catch { /* not saved; the page still works */ } }, [f]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const setLine = (id: string, patch: Partial<Line>) => set('expenses', f.expenses.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const setMember = (id: string, patch: Partial<Member>) => set('crew', f.crew.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  // Everything is read as numbers first; a field that can't be read is named instead of being treated as zero.
  const parsed = useMemo(() => {
    const problems: string[] = [];
    const cents = (text: string, what: string) => { const v = parseMoney(text); if (Number.isNaN(v)) { problems.push(what); return 0; } return v; };
    const num = (text: string, what: string) => { const v = parseNumber(text); if (Number.isNaN(v)) { problems.push(what); return 0; } return v; };
    const input = {
      grossCents: cents(f.gross, 'Gross'),
      expenseCents: f.expenses.map((l, i) => cents(l.amount, l.label.trim() || `Expense ${i + 1}`)),
      method: f.method,
      boatPct: num(f.boatPct, 'Boat %'), boatShares: num(f.boatShares, 'Boat shares'), skipperPct: num(f.skipperPct, 'Skipper %'),
      crew: f.crew.map((m, i) => ({ id: m.id, shares: num(m.shares, `${m.name.trim() || `Crew ${i + 1}`} shares`), chargesCents: cents(m.charges, `${m.name.trim() || `Crew ${i + 1}`} charges`) })),
    };
    return { input, problems };
  }, [f]);
  const r = useMemo(() => settle(parsed.input), [parsed]);
  const crewTotal = r.crew.reduce((a, c) => a + c.cutCents, 0);
  const paidOut = r.boatCents + r.skipperCents + crewTotal;
  const nameOf = (m: Member, i: number) => m.name.trim() || `Crew ${i + 1}`;

  const downloadCsv = () => {
    const rows: (string | number)[][] = [
      ['Settlement', f.trip, f.boat, f.date], [],
      ['Gross', (parsed.input.grossCents / 100).toFixed(2)],
      ...f.expenses.map((l, i) => ['Expense: ' + (l.label || i + 1), (parsed.input.expenseCents[i] / 100).toFixed(2)]),
      ['Net', (r.netCents / 100).toFixed(2)], ['Boat', (r.boatCents / 100).toFixed(2)], ['Skipper', (r.skipperCents / 100).toFixed(2)], [],
      ['Crew', 'Role', 'Shares', 'Cut', 'Charges', 'Take-home'],
      ...f.crew.map((m, i) => [nameOf(m, i), m.role, m.shares, (r.crew[i].cutCents / 100).toFixed(2), (r.crew[i].chargesCents / 100).toFixed(2), (r.crew[i].takeHomeCents / 100).toFixed(2)]),
    ];
    const url = URL.createObjectURL(new Blob([rows.map((row) => row.map(csvCell).join(',')).join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = `settlement${f.date ? '-' + f.date : ''}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const method = (m: Method, label: string) => (
    <label htmlFor={`method-${m}`} className={`flex-1 cursor-pointer brutal-border px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-center ${f.method === m ? 'bg-maritime text-ink font-bold' : 'text-white hover:bg-ink'}`}>
      <input id={`method-${m}`} type="radio" name="method" className="sr-only" checked={f.method === m} onChange={() => set('method', m)} /> {label}
    </label>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-12 py-4 sm:py-5 w-full">
      <div className="print:hidden">
        <div className="flex flex-wrap justify-between items-end gap-3 brutal-border-b pb-3 mb-3">
          <div>
            <h1 className="text-3xl sm:text-5xl font-display uppercase text-white tracking-tight leading-none">Settlement</h1>
            <p className="hidden sm:block text-maritime font-mono text-xs uppercase tracking-[0.2em] mt-2">Work out each crew member's share of a trip or season, then print the sheet.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 bg-maritime text-ink px-4 py-2 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors"><Printer className="w-4 h-4" aria-hidden="true" /> Print sheet</button>
            <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-2 brutal-border text-white px-4 py-2 font-mono text-[10px] uppercase tracking-widest hover:bg-surface transition-colors"><Download className="w-4 h-4" aria-hidden="true" /> CSV</button>
            <button type="button" onClick={() => { if (window.confirm('Clear everything and start a new settlement?')) setF(fresh()); }} className="inline-flex items-center gap-2 brutal-border text-muted px-3 py-2 font-mono text-[10px] uppercase tracking-widest hover:text-white transition-colors" aria-label="Start over"><RotateCcw className="w-4 h-4" aria-hidden="true" /></button>
          </div>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-widest text-muted mb-3">A planning aid, not tax or legal advice. Share systems differ from boat to boat; your crew agreement decides. Nothing here leaves your device.</p>

        <div className="grid gap-3 lg:grid-cols-2">
          <section className="brutal-border bg-surface p-3 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label htmlFor="st-trip" className={labelCls}>Trip or season</label><input id="st-trip" className={fieldCls} value={f.trip} onChange={(e) => set('trip', e.target.value)} placeholder="Summer seine" /></div>
              <div><label htmlFor="st-boat" className={labelCls}>Boat</label><input id="st-boat" className={fieldCls} value={f.boat} onChange={(e) => set('boat', e.target.value)} /></div>
              <div><label htmlFor="st-date" className={labelCls}>Settled on</label><input id="st-date" type="date" className={fieldCls} value={f.date} onChange={(e) => set('date', e.target.value)} /></div>
            </div>
            <div>
              <label htmlFor="st-gross" className={labelCls}>Gross (total of fish tickets, $)</label>
              <input id="st-gross" inputMode="decimal" className={fieldCls} value={f.gross} onChange={(e) => set('gross', e.target.value)} placeholder="0.00" />
            </div>
            <div>
              <p className={labelCls}>Shared expenses (come off the top)</p>
              <div className="space-y-2">
                {f.expenses.map((l, i) => (
                  <div key={l.id} className="flex gap-2 items-center">
                    <input aria-label={`Expense ${i + 1} name`} className={fieldCls} value={l.label} onChange={(e) => setLine(l.id, { label: e.target.value })} />
                    <input aria-label={`${l.label || `Expense ${i + 1}`} amount`} inputMode="decimal" className={`${fieldCls} max-w-[9rem]`} value={l.amount} onChange={(e) => setLine(l.id, { amount: e.target.value })} placeholder="0.00" />
                    <button type="button" aria-label={`Remove ${l.label || `expense ${i + 1}`}`} onClick={() => set('expenses', f.expenses.filter((x) => x.id !== l.id))} className="text-muted hover:text-white"><X className="w-4 h-4" aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {EXPENSE_PRESETS.map((p) => (
                  <button key={p} type="button" onClick={() => set('expenses', [...f.expenses, { id: uid(), label: p, amount: '' }])} className="brutal-border px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-muted hover:text-white inline-flex items-center gap-1"><Plus className="w-3 h-3" aria-hidden="true" />{p}</button>
                ))}
              </div>
            </div>
          </section>

          <section className="brutal-border bg-surface p-3 space-y-3">
            <div>
              <p className={labelCls}>How the net is split</p>
              <div className="flex gap-2">{method('percent', 'Boat takes a %')}{method('shares', 'Boat counts as shares')}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {f.method === 'percent' ? (
                <div><label htmlFor="st-boatpct" className={labelCls}>Boat's % of net</label><input id="st-boatpct" inputMode="decimal" className={fieldCls} value={f.boatPct} onChange={(e) => set('boatPct', e.target.value)} /></div>
              ) : (
                <div><label htmlFor="st-boatshares" className={labelCls}>Boat's shares</label><input id="st-boatshares" inputMode="decimal" className={fieldCls} value={f.boatShares} onChange={(e) => set('boatShares', e.target.value)} /></div>
              )}
              <div><label htmlFor="st-skipper" className={labelCls}>Skipper's % of net (optional)</label><input id="st-skipper" inputMode="decimal" className={fieldCls} value={f.skipperPct} onChange={(e) => set('skipperPct', e.target.value)} placeholder="0" /></div>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
              {f.method === 'percent' ? 'The skipper % comes off the net first, then the boat takes its %, and the crew split the rest by their shares.' : 'The skipper % comes off the net first. The rest is divided by total shares: the boat\'s plus every crew member\'s.'}
            </p>

            <div>
              <p className={labelCls}>Crew</p>
              <div className="space-y-2">
                {f.crew.map((m, i) => (
                  <div key={m.id} className="grid grid-cols-[1fr_5rem_6.5rem_auto] sm:grid-cols-[1fr_8rem_5rem_6.5rem_auto] gap-2 items-center">
                    <input aria-label={`Crew ${i + 1} name`} className={fieldCls} value={m.name} onChange={(e) => setMember(m.id, { name: e.target.value })} placeholder={`Crew ${i + 1}`} />
                    <input aria-label={`Crew ${i + 1} role`} className={`${fieldCls} hidden sm:block`} value={m.role} onChange={(e) => setMember(m.id, { role: e.target.value })} placeholder="Role" />
                    <input aria-label={`${nameOf(m, i)} shares`} inputMode="decimal" className={fieldCls} value={m.shares} onChange={(e) => setMember(m.id, { shares: e.target.value })} placeholder="Shares" />
                    <input aria-label={`${nameOf(m, i)} charges`} inputMode="decimal" className={fieldCls} value={m.charges} onChange={(e) => setMember(m.id, { charges: e.target.value })} placeholder="Charges $" />
                    <button type="button" aria-label={`Remove ${nameOf(m, i)}`} onClick={() => set('crew', f.crew.filter((x) => x.id !== m.id))} className="text-muted hover:text-white"><X className="w-4 h-4" aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => set('crew', [...f.crew, { id: uid(), name: '', role: '', shares: '1', charges: '' }])} className="mt-2 brutal-border px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-muted hover:text-white inline-flex items-center gap-1"><Plus className="w-3 h-3" aria-hidden="true" />Add crew member</button>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted mt-2">Shares: 1 is a full share, 0.5 a half share, 1.25 a full share plus a quarter (a skiff man, say). Charges: advances, grocery bills or lost gear taken out of that person's cut.</p>
            </div>
          </section>
        </div>

        <section className="brutal-border bg-surface p-3 mt-3" aria-live="polite" data-testid="settlement-result">
          {parsed.problems.length > 0 && <p className="text-amber-300 font-mono text-xs uppercase tracking-widest mb-2">Check these entries: {Array.from(new Set(parsed.problems)).join(', ')}. Use plain numbers like 1234.50.</p>}
          {r.warnings.map((w) => <p key={w} className="text-amber-300 font-mono text-xs uppercase tracking-widest mb-2">{w}</p>)}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-3">
            {([['Gross', parsed.input.grossCents], ['Expenses', r.expensesCents], ['Net', r.netCents], ['Boat', r.boatCents], ['Skipper', r.skipperCents]] as [string, number][]).map(([k, v]) => (
              <div key={k}><p className="font-mono text-[10px] uppercase tracking-widest text-muted">{k}</p><p className="font-display text-2xl text-white">{money(v)}</p></div>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-xs uppercase tracking-widest text-left">
              <thead><tr className="text-muted brutal-border-b"><th className="py-1.5 pr-3 font-normal">Crew</th><th className="py-1.5 pr-3 font-normal text-right">Shares</th><th className="py-1.5 pr-3 font-normal text-right">Cut</th><th className="py-1.5 pr-3 font-normal text-right">Charges</th><th className="py-1.5 font-normal text-right">Take-home</th></tr></thead>
              <tbody>
                {f.crew.map((m, i) => (
                  <tr key={m.id} className="brutal-border-b last:border-b-0 text-white">
                    <td className="py-1.5 pr-3">{nameOf(m, i)}{m.role && <span className="text-muted"> · {m.role}</span>}</td>
                    <td className="py-1.5 pr-3 text-right">{m.shares || 0}</td>
                    <td className="py-1.5 pr-3 text-right">{money(r.crew[i].cutCents)}</td>
                    <td className="py-1.5 pr-3 text-right">{r.crew[i].chargesCents ? money(-r.crew[i].chargesCents) : '—'}</td>
                    <td className={`py-1.5 text-right font-bold ${r.crew[i].takeHomeCents < 0 ? 'text-amber-300' : 'text-maritime'}`}>{money(r.crew[i].takeHomeCents)}{r.crew[i].takeHomeCents < 0 && ' (owes)'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted mt-2">Check: boat + skipper + crew cuts = {money(paidOut)}{paidOut === r.netCents ? ', the net, to the cent.' : `, but the net is ${money(r.netCents)} (see the notes above).`} Your entries are kept on this device only.</p>
        </section>
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted mt-3">Looking for crew? <Link to="/crew" className="underline underline-offset-4 hover:text-white">Browse profiles</Link>. Hiring? <Link to="/post-job" className="underline underline-offset-4 hover:text-white">Post a job</Link>.</p>
      </div>

      {/* What prints: a plain black-on-white sheet, with none of the site around it. */}
      <div className="hidden print:block text-black bg-white" style={{ fontFamily: 'system-ui, sans-serif' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Settlement{f.trip && `: ${f.trip}`}</h1>
        <p style={{ marginBottom: 12 }}>{[f.boat && `Boat: ${f.boat}`, f.date && `Settled: ${f.date}`].filter(Boolean).join('   ')}</p>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 12 }}>
          <tbody>
            <tr><td>Gross</td><td style={{ textAlign: 'right' }}>{money(parsed.input.grossCents)}</td></tr>
            {f.expenses.map((l, i) => parsed.input.expenseCents[i] ? <tr key={l.id}><td>&nbsp;&nbsp;less {l.label || `expense ${i + 1}`}</td><td style={{ textAlign: 'right' }}>{money(-parsed.input.expenseCents[i])}</td></tr> : null)}
            <tr style={{ fontWeight: 700 }}><td>Net</td><td style={{ textAlign: 'right' }}>{money(r.netCents)}</td></tr>
            {r.skipperCents > 0 && <tr><td>Skipper ({parsed.input.skipperPct}% of net)</td><td style={{ textAlign: 'right' }}>{money(r.skipperCents)}</td></tr>}
            <tr><td>Boat ({f.method === 'percent' ? `${parsed.input.boatPct}% of net` : `${parsed.input.boatShares} share${parsed.input.boatShares === 1 ? '' : 's'}`})</td><td style={{ textAlign: 'right' }}>{money(r.boatCents)}</td></tr>
          </tbody>
        </table>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr style={{ borderBottom: '1px solid #000', textAlign: 'left' }}><th>Crew</th><th style={{ textAlign: 'right' }}>Shares</th><th style={{ textAlign: 'right' }}>Cut</th><th style={{ textAlign: 'right' }}>Charges</th><th style={{ textAlign: 'right' }}>Take-home</th></tr></thead>
          <tbody>
            {f.crew.map((m, i) => (
              <tr key={m.id} style={{ borderBottom: '1px solid #ccc' }}>
                <td>{nameOf(m, i)}{m.role && ` (${m.role})`}</td><td style={{ textAlign: 'right' }}>{m.shares || 0}</td>
                <td style={{ textAlign: 'right' }}>{money(r.crew[i].cutCents)}</td><td style={{ textAlign: 'right' }}>{r.crew[i].chargesCents ? money(-r.crew[i].chargesCents) : ''}</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }}>{money(r.crew[i].takeHomeCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ marginTop: 28 }}>Signed: ______________________ &nbsp;&nbsp;&nbsp; Skipper: ______________________</p>
        <p style={{ fontSize: 10, color: '#555', marginTop: 12 }}>Worked out with the Dockline settlement calculator. A planning aid only: the crew agreement decides.</p>
      </div>
    </div>
  );
}
