import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { api } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';

// Admin tools for the people on the site: find someone, see what they have posted, and suspend, demote or remove them.

interface Person {
  id: string; name: string; email: string; role: string; captainStatus: string | null; emailConfirmed: boolean;
  suspended: boolean; suspendedAt: string | null; suspendedReason: string | null; createdAt: string;
  jobs: number; crewProfiles: number; posts: number;
}
interface Detail {
  user: Person & { boatName: string | null; phone: string | null; bio: string | null; applicationsSent: number; reports: number };
  jobs: { id: string; title: string; boatName: string; status: string; postedAt: string }[];
  crew: { id: string; name: string; postedAt: string }[];
  posts: { id: string; content: string; status: string; isRepost: boolean; createdAt: string }[];
  log: { admin: string; action: string; detail: string | null; at: string }[];
}
interface Overview {
  users: number; newThisWeek: number; captains: number; pendingCaptains: number; suspended: number; unconfirmed: number;
  openJobs: number; crewProfiles: number; posts: number;
}
interface LogEntry { id: string; admin: string; action: string; target: string | null; detail: string | null; at: string }

const FILTERS: [string, string][] = [['all', 'ALL'], ['captains', 'CAPTAINS'], ['pending', 'AWAITING APPROVAL'], ['suspended', 'SUSPENDED'], ['unconfirmed', 'UNCONFIRMED EMAIL'], ['admins', 'ADMINS']];
const PAGE = 25;

const field = 'w-full p-3 bg-ink brutal-border text-white placeholder-muted font-mono text-xs tracking-widest outline-none focus:border-maritime transition-colors';
const quiet = 'brutal-border bg-ink text-white hover:bg-white hover:text-ink px-4 py-2 font-mono text-[10px] uppercase tracking-widest transition-colors disabled:opacity-40';
const danger = 'brutal-border bg-ink text-red-400 hover:bg-red-500 hover:text-white px-4 py-2 font-mono text-[10px] uppercase tracking-widest transition-colors disabled:opacity-40';

const ACTION_TEXT: Record<string, string> = {
  suspend: 'suspended', unsuspend: 'lifted the suspension of', revoke_captain: 'took captain status from', delete_account: 'deleted the account of',
  approve_captain: 'approved captain', reject_captain: 'rejected captain', remove_job_listing: 'removed a job listing by',
  remove_crew_profile: 'removed a crew profile by', remove_post: 'removed a post by',
};
const describe = (l: { admin: string; action: string; target?: string | null; detail?: string | null }) =>
  `${l.admin} ${ACTION_TEXT[l.action] ?? l.action.replace(/_/g, ' ')}${l.target ? ` ${l.target}` : ''}${l.detail ? ` (${l.detail})` : ''}`;

// A button that asks "are you sure?" by changing its label first, so a stray click can't remove anything.
function Sure({ children, onConfirm, className = danger, disabled }: { children: string; onConfirm: () => void; className?: string; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button type="button" disabled={disabled} className={className} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? 'CLICK AGAIN TO CONFIRM' : children}
    </button>
  );
}

function Badge({ tone, children }: { tone: 'good' | 'warn' | 'bad' | 'plain'; children: string }) {
  const color = { good: 'text-maritime border-maritime/50', warn: 'text-amber-300 border-amber-400/50', bad: 'text-red-400 border-red-500/60', plain: 'text-muted border-white/20' }[tone];
  return <span className={`border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest ${color}`}>{children}</span>;
}

function PersonBadges({ p }: { p: Person }) {
  return (
    <div className="flex flex-wrap gap-2">
      {p.role === 'admin' && <Badge tone="good">ADMIN</Badge>}
      {p.role === 'captain' && p.captainStatus === 'verified' && <Badge tone="good">CAPTAIN</Badge>}
      {p.captainStatus === 'pending' && <Badge tone="warn">CAPTAIN PENDING</Badge>}
      {p.role === 'vendor' && <Badge tone="plain">VENDOR</Badge>}
      {p.suspended && <Badge tone="bad">SUSPENDED</Badge>}
      {!p.emailConfirmed && <Badge tone="warn">EMAIL NOT CONFIRMED</Badge>}
    </div>
  );
}

function PersonPanel({ id, onChanged, onGone }: { id: string; onChanged: () => void; onGone: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setD(await api.get<Detail>(`/api/admin/users/${id}`));
      setError('');
    } catch (e) {
      setError(friendlyError(e));
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const run = async (what: () => Promise<unknown>, done: string, gone = false) => {
    setBusy(true);
    try {
      await what();
      toast(done);
      onChanged();
      if (gone) onGone(); else await load();
    } catch (e) {
      toast(friendlyError(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (error) return <p role="alert" className="font-mono text-xs text-red-300 p-4">{error}</p>;
  if (!d) return <p className="font-mono text-[10px] uppercase tracking-widest text-muted p-4">LOADING...</p>;
  const u = d.user;
  const isAdmin = u.role === 'admin';

  const removal = (label: string, url: string) => (
    <Sure disabled={busy} onConfirm={() => run(() => api.del(url), `${label} removed. ${u.name} was told.`)}>REMOVE</Sure>
  );

  return (
    <div className="border-t border-white/10 p-6 space-y-6 bg-surface/40">
      <div className="grid sm:grid-cols-2 gap-x-8 gap-y-1 font-mono text-[10px] uppercase tracking-widest text-muted">
        <div>EMAIL: <a href={`mailto:${u.email}`} className="text-maritime normal-case underline underline-offset-2">{u.email}</a></div>
        <div>JOINED: <span className="text-white">{new Date(u.createdAt).toLocaleDateString()}</span></div>
        {u.boatName && <div>VESSEL: <span className="text-white">{u.boatName}</span></div>}
        {u.phone && <div>PHONE: <span className="text-white">{u.phone}</span></div>}
        <div>APPLICATIONS SENT: <span className="text-white">{u.applicationsSent}</span></div>
        <div>REPORTS ON THEIR POSTS: <span className={u.reports ? 'text-red-400' : 'text-white'}>{u.reports}</span></div>
        {u.suspended && <div className="sm:col-span-2 text-red-300">SUSPENDED {formatDistanceToNow(new Date(u.suspendedAt!), { addSuffix: true })}{u.suspendedReason ? `: ${u.suspendedReason}` : ''}</div>}
      </div>

      {[
        { title: 'JOB LISTINGS', items: d.jobs.map((j) => ({ key: j.id, text: `${j.title} • F/V ${j.boatName} • ${j.status.toUpperCase()}`, link: `/jobs?job=${j.id}`, url: `/api/jobs/${j.id}`, label: 'Listing' })) },
        { title: 'CREW PROFILES', items: d.crew.map((c) => ({ key: c.id, text: c.name, link: null, url: `/api/crew/${c.id}`, label: 'Profile' })) },
        { title: 'POSTS', items: d.posts.map((p) => ({ key: p.id, text: `${p.isRepost ? '[REPOST] ' : ''}${p.content || '(photo or price report)'}`, link: `/the-loop?post=${p.id}`, url: `/api/posts/${p.id}`, label: 'Post' })) },
      ].map((group) => group.items.length > 0 && (
        <div key={group.title}>
          <h4 className="font-mono text-[10px] uppercase tracking-widest text-maritime mb-2">{group.title} ({group.items.length})</h4>
          <ul className="space-y-2">
            {group.items.map((it) => (
              <li key={it.key} className="flex flex-wrap items-center justify-between gap-3 bg-ink brutal-border p-3">
                <span className="font-sans text-sm text-neutral-200 break-words min-w-0 flex-1">{it.text}</span>
                <span className="flex gap-2 shrink-0">
                  {it.link && <Link to={it.link} className={quiet}>VIEW</Link>}
                  {removal(it.label, it.url)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {isAdmin ? (
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Admin accounts are changed from the server (npm run admin).</p>
      ) : (
        <div className="space-y-5 pt-2 border-t border-white/10">
          {u.suspended ? (
            <div>
              <button type="button" disabled={busy} className={quiet} onClick={() => run(() => api.post(`/api/admin/users/${id}/unsuspend`), `${u.name} can sign in again.`)}>
                LIFT SUSPENSION
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor={`reason-${id}`} className="block font-mono text-[10px] uppercase tracking-widest text-white">Suspend (they are signed out and their content is hidden)</label>
              <div className="flex flex-wrap gap-3">
                <input id={`reason-${id}`} className={`${field} flex-1 min-w-[12rem]`} placeholder="Reason, shown to them (optional)" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
                <Sure disabled={busy} onConfirm={() => run(() => api.post(`/api/admin/users/${id}/suspend`, { reason: reason.trim() || undefined }), `${u.name} was suspended.`)}>SUSPEND</Sure>
              </div>
            </div>
          )}

          {u.role === 'captain' && (
            <div>
              <Sure disabled={busy} className={danger} onConfirm={() => run(() => api.post(`/api/admin/users/${id}/revoke-captain`), `${u.name} is no longer a captain; their open jobs were closed.`)}>
                REMOVE CAPTAIN STATUS
              </Sure>
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor={`del-${id}`} className="block font-mono text-[10px] uppercase tracking-widest text-red-400">Delete account and everything on it (type their email)</label>
            <div className="flex flex-wrap gap-3">
              <input id={`del-${id}`} className={`${field} flex-1 min-w-[12rem]`} placeholder={u.email} value={confirmEmail} autoComplete="off" onChange={(e) => setConfirmEmail(e.target.value)} />
              <Sure disabled={busy || confirmEmail.trim().toLowerCase() !== u.email.toLowerCase()}
                onConfirm={() => run(() => api.post(`/api/admin/users/${id}/delete`, { confirm: confirmEmail }), `${u.name}'s account was deleted.`, true)}>
                DELETE ACCOUNT
              </Sure>
            </div>
          </div>
        </div>
      )}

      {d.log.length > 0 && (
        <div>
          <h4 className="font-mono text-[10px] uppercase tracking-widest text-maritime mb-2">HISTORY</h4>
          <ul className="space-y-1 font-mono text-[10px] uppercase tracking-widest text-muted">
            {d.log.map((l, i) => <li key={i}>{formatDistanceToNow(new Date(l.at), { addSuffix: true })} • {describe({ admin: l.admin, action: l.action, detail: l.detail })}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AdminPeople() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [people, setPeople] = useState<Person[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[] | null>(null);
  const seq = useRef(0);

  const loadOverview = useCallback(() => { api.get<Overview>('/api/admin/overview').then(setOverview).catch(() => {}); }, []);
  useEffect(loadOverview, [loadOverview]);

  // `more` appends the next page instead of starting over. Slow answers to an older search are ignored.
  const search = useCallback(async (more = false, offset = 0) => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const d = await api.get<{ total: number; users: Person[] }>(`/api/admin/users?filter=${filter}&q=${encodeURIComponent(q.trim())}&limit=${PAGE}&offset=${offset}`);
      if (mine !== seq.current) return;
      setPeople((prev) => (more ? [...prev, ...d.users] : d.users));
      setTotal(d.total);
      setError('');
    } catch (e) {
      if (mine === seq.current) setError(friendlyError(e));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [filter, q]);

  useEffect(() => {
    const t = setTimeout(() => search(), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [search, q]);

  const refresh = () => { loadOverview(); search(); if (log) showLog(); };
  const showLog = async () => {
    try { setLog((await api.get<{ entries: LogEntry[] }>('/api/admin/log')).entries); } catch (e) { toast(friendlyError(e), 'error'); }
  };

  const stats: [string, number | undefined][] = [
    ['PEOPLE', overview?.users], ['NEW THIS WEEK', overview?.newThisWeek], ['CAPTAINS', overview?.captains],
    ['SUSPENDED', overview?.suspended], ['OPEN JOBS', overview?.openJobs], ['CREW PROFILES', overview?.crewProfiles],
  ];

  return (
    <section aria-labelledby="people-title" className="space-y-5">
      <h3 id="people-title" className="text-maritime font-mono text-[10px] uppercase tracking-widest">PEOPLE ({overview?.users ?? '…'})</h3>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map(([name, value]) => (
          <div key={name} className="bg-ink brutal-border p-3">
            <div className="font-display text-2xl text-white">{value ?? '–'}</div>
            <div className="font-mono text-[9px] uppercase tracking-widest text-muted">{name}</div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <label htmlFor="people-search" className="sr-only">Search people by name or email</label>
        <input id="people-search" type="search" className={field} placeholder="SEARCH BY NAME OR EMAIL" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter people">
          {FILTERS.map(([key, name]) => (
            <button
              key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
              className={`brutal-border px-3 py-2 font-mono text-[10px] uppercase tracking-widest transition-colors ${filter === key ? 'bg-maritime text-ink font-bold' : 'bg-ink text-white hover:bg-white hover:text-ink'}`}
            >
              {name}{key === 'pending' && overview?.pendingCaptains ? ` (${overview.pendingCaptains})` : ''}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="font-mono text-xs text-red-300 border border-red-500/50 bg-red-500/10 p-3">{error}</p>}

      {people.length === 0 && !loading && !error ? (
        <div className="bg-ink brutal-border p-8 border-dashed border-muted/50 text-center">
          <span className="text-muted font-mono text-[10px] uppercase tracking-widest">NOBODY MATCHES</span>
        </div>
      ) : (
        <ul className="space-y-3">
          {people.map((p) => (
            <li key={p.id} className={`bg-ink brutal-border ${p.suspended ? 'border-red-500/40' : ''}`}>
              <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-2">
                  <div className="font-display text-white tracking-wide break-words">{p.name}</div>
                  <div className="font-mono text-[10px] tracking-widest text-muted break-all">
                    {p.email} • JOINED {new Date(p.createdAt).toLocaleDateString()} • {p.jobs} JOBS • {p.crewProfiles} PROFILES • {p.posts} POSTS
                  </div>
                  <PersonBadges p={p} />
                </div>
                <button type="button" className={quiet} aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                  {open === p.id ? 'CLOSE' : 'MANAGE'}
                </button>
              </div>
              {open === p.id && <PersonPanel id={p.id} onChanged={refresh} onGone={() => { setOpen(null); }} />}
            </li>
          ))}
        </ul>
      )}

      {people.length < total && (
        <button type="button" disabled={loading} className={quiet} onClick={() => search(true, people.length)}>
          {loading ? 'LOADING...' : `SHOW MORE (${total - people.length} LEFT)`}
        </button>
      )}

      <div className="pt-4">
        {log === null ? (
          <button type="button" className={quiet} onClick={showLog}>SHOW ADMIN ACTIVITY LOG</button>
        ) : (
          <div className="space-y-2">
            <h4 className="font-mono text-[10px] uppercase tracking-widest text-maritime">ADMIN ACTIVITY (LAST {log.length})</h4>
            {log.length === 0 ? (
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">NOTHING YET</p>
            ) : (
              <ul className="space-y-1 font-mono text-[10px] uppercase tracking-widest text-muted">
                {log.map((l) => <li key={l.id}>{formatDistanceToNow(new Date(l.at), { addSuffix: true })} • {describe(l)}</li>)}
              </ul>
            )}
            <button type="button" className={quiet} onClick={() => setLog(null)}>HIDE</button>
          </div>
        )}
      </div>
    </section>
  );
}
