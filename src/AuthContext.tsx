import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './lib/api';

export type CaptainStatus = 'pending' | 'verified' | 'rejected' | null;

// The signed-in person. `uid`, `displayName` and `photoURL` are kept as aliases so pages written
// for the old sign-in keep working unchanged.
export interface AuthUser {
  id: string;
  uid: string;
  email: string;
  name: string;
  displayName: string;
  photoURL: string | null;
  role: string;
  captainStatus: CaptainStatus;
  emailVerified: boolean;
}

// What the server can do with email: send it at all, and whether it insists on confirmed addresses.
export interface MailInfo { enabled: boolean; verificationRequired: boolean }

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  mail: MailInfo;
  role: string | null;
  captainStatus: CaptainStatus;
  // Admins, and captains an admin has approved, may post jobs.
  canPostJobs: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null, loading: true, mail: { enabled: false, verificationRequired: false }, role: null, captainStatus: null, canPostJobs: false,
  signIn: async () => {}, signUp: async () => {}, signOut: async () => {}, refresh: async () => {},
});

export const useAuth = () => useContext(AuthContext);

interface ApiUser { id: string; email: string; name: string; role: string; captainStatus: CaptainStatus; avatarUrl: string | null; emailVerified: boolean }

const toAuthUser = (u: ApiUser): AuthUser => ({
  id: u.id, uid: u.id, email: u.email, name: u.name, displayName: u.name, photoURL: u.avatarUrl,
  role: u.role, captainStatus: u.captainStatus, emailVerified: u.emailVerified,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mail, setMail] = useState<MailInfo>({ enabled: false, verificationRequired: false });

  const refresh = useCallback(async () => {
    try {
      const { user: u, mail: m } = await api.get<{ user: ApiUser | null; mail: MailInfo }>('/api/auth/me');
      setUser(u ? toAuthUser(u) : null);
      if (m) setMail(m);
    } catch {
      /* offline: keep what we know */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Pick up changes made elsewhere (an admin approving your captain application, signing out on
    // another tab) when the tab regains focus.
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    const timer = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 60_000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [refresh]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { user: u } = await api.post<{ user: ApiUser }>('/api/auth/login', { email, password });
    setUser(toAuthUser(u));
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const { user: u } = await api.post<{ user: ApiUser }>('/api/auth/register', { name, email, password });
    setUser(toAuthUser(u));
  }, []);

  const signOut = useCallback(async () => {
    try { await api.post('/api/auth/logout'); } finally { setUser(null); }
  }, []);

  const value = useMemo<AuthContextType>(() => ({
    user, loading, mail, role: user?.role ?? null, captainStatus: user?.captainStatus ?? null,
    canPostJobs: user?.role === 'admin' || (user?.role === 'captain' && user.captainStatus === 'verified'),
    signIn, signUp, signOut, refresh,
  }), [user, loading, mail, signIn, signUp, signOut, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
