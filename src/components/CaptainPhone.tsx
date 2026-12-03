import { useState } from 'react';
import { api } from '../lib/api';
import type { AuthUser } from '../AuthContext';

interface Props {
  job: { id: string; authorId?: string; hideCaptainPhone?: boolean };
  user: AuthUser | null;
}

// A captain's number is not part of the public job. The server hands it only to signed-in people,
// and not to anyone but the captain when the captain chose to hide it. It is fetched on request.
export default function CaptainPhone({ job, user }: Props) {
  const [phone, setPhone] = useState<string | null | undefined>(undefined); // undefined = not asked yet
  const [loading, setLoading] = useState(false);
  const isOwner = !!user && user.id === job.authorId;
  const hiddenTag = isOwner && job.hideCaptainPhone
    ? <span className="text-maritime font-bold"> (HIDDEN FROM CREW)</span>
    : null;

  if (job.hideCaptainPhone && !isOwner) {
    return <span className="text-maritime">PHONE: HIDDEN BY CAPTAIN (IN-APP CONTACT ONLY)</span>;
  }
  if (!user) {
    return <span className="text-maritime">PHONE: (LOGIN TO VIEW)</span>;
  }
  if (phone !== undefined) {
    return <span className="text-neutral-400">PHONE: {phone || 'NOT PROVIDED'}{hiddenTag}</span>;
  }

  const reveal = async () => {
    setLoading(true);
    try {
      setPhone((await api.get<{ phone: string | null }>(`/api/jobs/${encodeURIComponent(job.id)}/contact`)).phone);
    } catch {
      setPhone(null); // not shared with you, or an example listing
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={reveal}
      disabled={loading}
      className="text-maritime hover:text-white underline underline-offset-2 transition-colors disabled:opacity-50"
    >
      {loading ? 'LOADING…' : 'PHONE: SHOW NUMBER'}{hiddenTag}
    </button>
  );
}
