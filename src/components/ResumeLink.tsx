import type { AuthUser } from '../AuthContext';

interface Props {
  crew: { id: string; authorId?: string; hasResume?: boolean };
  user: AuthUser | null;
  canView: boolean; // approved captain or admin
}

// A resume is private: the server only serves it to its owner, admins and approved captains.
// The public profile just says whether one exists.
export default function ResumeLink({ crew, user, canView }: Props) {
  if (!crew.hasResume) return null;

  const isOwner = !!user && user.id === crew.authorId;
  const note = 'font-mono text-[10px] uppercase tracking-widest text-muted';

  let body;
  if (!user) {
    body = <p className={note}>Sign in as an approved captain to view resumes.</p>;
  } else if (!canView && !isOwner) {
    body = <p className={note}>Resumes are visible to approved captains.</p>;
  } else {
    body = (
      <a
        href={`/api/crew/${encodeURIComponent(crew.id)}/resume`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 bg-surface brutal-border px-4 py-2 hover:bg-white hover:text-ink transition-colors font-mono text-[10px] uppercase tracking-widest text-white"
      >
        VIEW RESUME
      </a>
    );
  }

  return (
    <div>
      <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-2">RESUME</h3>
      {body}
    </div>
  );
}
