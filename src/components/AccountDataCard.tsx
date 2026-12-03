import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { api, ApiError } from '../lib/api';
import { friendlyError } from '../lib/errors';
import { toast } from '../lib/toast';

const input =
  'w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs tracking-widest outline-none focus:border-maritime transition-colors';
const label = 'block text-white font-mono text-xs uppercase tracking-widest';
const alertBox = 'font-mono text-xs leading-relaxed text-red-300 border border-red-500/50 bg-red-500/10 p-3';

// Take your data with you, or leave. Both ask for the password again.
export default function AccountDataCard() {
  const { user, role, refresh } = useAuth();
  const navigate = useNavigate();

  const [exportPassword, setExportPassword] = useState('');
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  if (!user) return null;

  // The server answers with a file, so this reads the response as a blob and hands it to the browser to save.
  const download = async (e: FormEvent) => {
    e.preventDefault();
    setExportError('');
    setExporting(true);
    try {
      let res: Response;
      try {
        res = await fetch('/api/account/export', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'X-Requested-With': 'dockline', 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: exportPassword }),
        });
      } catch {
        throw new ApiError(0, 'network', 'No connection. Check your signal and try again.');
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new ApiError(res.status, data.error ?? 'error', data.message ?? 'Something went wrong. Please try again.');
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = `dockline-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setExportPassword('');
      toast('Your data was downloaded.');
    } catch (err) {
      setExportError(friendlyError(err));
    } finally {
      setExporting(false);
    }
  };

  const remove = async (e: FormEvent) => {
    e.preventDefault();
    setDeleteError('');
    setDeleting(true);
    try {
      await api.post('/api/account/delete', { password, confirm });
      await refresh();
      toast('Your account was deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(friendlyError(err));
      setDeleting(false);
    }
  };

  return (
    <section className="bg-ink brutal-border p-5" aria-labelledby="your-data-title">
      <h2 id="your-data-title" className="text-2xl font-display uppercase text-white mb-1">YOUR DATA</h2>
      <p className="font-mono text-xs tracking-widest text-muted mb-6">Take a copy, or close your account.</p>

      <form onSubmit={download} className="space-y-4" noValidate>
        <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest">DOWNLOAD MY DATA</h3>
        <p className="font-mono text-xs leading-relaxed text-neutral-300">
          A single file with your profile, listings, posts, messages and the files you uploaded, in plain text you can open anywhere.
          It does not include your password.
        </p>
        <div className="space-y-2">
          <label htmlFor="export-password" className={label}>Your password</label>
          <input
            id="export-password" type="password" className={input} value={exportPassword} onChange={(e) => setExportPassword(e.target.value)}
            autoComplete="current-password" maxLength={128} required
          />
        </div>
        {exportError && <p role="alert" className={alertBox}>{exportError}</p>}
        <button
          type="submit" disabled={exporting || !exportPassword}
          className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
        >
          {exporting ? 'PREPARING...' : 'DOWNLOAD MY DATA'}
        </button>
      </form>

      <div className="mt-10 pt-8 border-t border-white/10">
        <h3 className="text-red-400 font-mono text-[10px] uppercase tracking-widest mb-3">DELETE MY ACCOUNT</h3>
        {role === 'admin' ? (
          <p className="font-mono text-xs leading-relaxed text-amber-200 border border-amber-400/40 bg-amber-400/10 p-4">
            Admin accounts are removed from the server console, not from the site. This keeps the site from ever being left without an admin.
          </p>
        ) : !open ? (
          <>
            <p className="font-mono text-xs leading-relaxed text-neutral-300 mb-4">
              This permanently removes your account and everything on it. It cannot be undone.
            </p>
            <button
              type="button" onClick={() => setOpen(true)} aria-expanded={false}
              className="brutal-border bg-ink text-red-400 hover:bg-red-500 hover:text-white px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] transition-colors"
            >
              DELETE MY ACCOUNT...
            </button>
          </>
        ) : (
          <form onSubmit={remove} className="space-y-4" noValidate>
            <div className="font-mono text-xs leading-relaxed text-neutral-300 border border-red-500/40 bg-red-500/5 p-4 space-y-2">
              <p className="text-white">This will permanently delete:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>your profile, photo and sign-in</li>
                <li>your job listings, crew profiles, resume, posts, replies and saved jobs</li>
                <li>every application and offer you sent or received, with its replies. <strong className="text-white">The other person loses their copy too.</strong></li>
                <li>reposts and quotes of your posts</li>
              </ul>
              <p>People waiting on your open jobs are emailed that the jobs are gone. Download your data first if you want a copy.</p>
            </div>
            <div className="space-y-2">
              <label htmlFor="delete-password" className={label}>Your password</label>
              <input
                id="delete-password" type="password" className={input} value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password" maxLength={128} required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="delete-confirm" className={label}>Type DELETE to confirm</label>
              <input
                id="delete-confirm" className={input} value={confirm} onChange={(e) => setConfirm(e.target.value)}
                autoComplete="off" autoCapitalize="characters" spellCheck={false} required
              />
            </div>
            {deleteError && <p role="alert" className={alertBox}>{deleteError}</p>}
            <div className="flex flex-wrap gap-3">
              <button
                type="submit" disabled={deleting || !password || confirm !== 'DELETE'}
                className="bg-red-600 text-white px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-red-500 disabled:opacity-40"
              >
                {deleting ? 'DELETING...' : 'DELETE EVERYTHING'}
              </button>
              <button
                type="button" onClick={() => { setOpen(false); setPassword(''); setConfirm(''); setDeleteError(''); }}
                className="brutal-border bg-ink text-white px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] hover:bg-white hover:text-ink transition-colors"
              >
                KEEP MY ACCOUNT
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
