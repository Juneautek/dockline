import { useState,useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { api } from '../lib/api';
import { usePolling } from '../lib/hooks';
import { friendlyError } from '../lib/errors';
import { motion,AnimatePresence } from 'framer-motion';
import { Mail,Briefcase,User,MapPin,Trash2,CheckCircle,Star,Clock,Shield } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Link,useSearchParams } from 'react-router-dom';
import { toast } from '../lib/toast';
import AdminPeople from '../components/AdminPeople';
import AdminFacilities from '../components/AdminFacilities';
import ReviewsPanel from '../components/ReviewsPanel';
import RemindersPanel, { urgentCount } from '../components/RemindersPanel';
import type { RemindersData } from '../components/RemindersPanel';
import type { MyReviews } from '../components/ReviewsPanel';
import { DecisionButtons, JOB_STATUS_LABEL, ReplyThread, StatusBadge } from '../components/ApplicationBits';

type Tab = 'overview' | 'notifications' | 'saved' | 'applications' | 'reviews' | 'reminders' | 'posts' | 'admin';
const VALID_TABS: Tab[] = ['overview', 'notifications', 'saved', 'applications', 'reviews', 'reminders', 'posts', 'admin'];

function SavedCrewCard({ crew, onSaveNote, onRemove }: { crew: any; onSaveNote: (id: string, note: string) => void; onRemove: (id: string) => void }) {
  const [note, setNote] = useState<string>(crew.note ?? '');
  useEffect(() => setNote(crew.note ?? ''), [crew.note]);
  const dirty = note !== (crew.note ?? '');
  return (
    <div className="bg-ink brutal-border p-6 flex flex-col gap-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 brutal-border bg-surface flex items-center justify-center font-display text-white overflow-hidden shrink-0">
            {crew.avatar ? <img src={crew.avatar} alt="" className="w-full h-full object-cover" /> : crew.name.charAt(0)}
          </div>
          <div>
            <h4 className="text-2xl font-display uppercase text-white">
              {crew.name}
              {!crew.isActive && <span className="ml-3 align-middle border border-amber-400/50 text-amber-300 px-2 py-0.5 font-mono text-[9px] tracking-widest">NOT LISTED</span>}
            </h4>
            <div className="font-mono text-[10px] uppercase tracking-widest text-muted mt-1">
              {[crew.experience && `${crew.experience} EXP`, crew.location, (crew.roles ?? []).join(', ')].filter(Boolean).join(' • ')}
            </div>
          </div>
        </div>
        <div className="flex gap-4 w-full md:w-auto">
          <Link to={`/crew?id=${crew.id}`} className="flex-1 md:flex-none bg-surface text-white px-6 py-3 font-mono text-[10px] uppercase tracking-widest brutal-border hover:bg-white hover:text-ink transition-colors text-center">VIEW PROFILE</Link>
          <button onClick={() => onRemove(crew.id)} aria-label={`Remove ${crew.name} from saved crew`} className="p-3 brutal-border bg-ink text-muted hover:text-red-500 transition-colors">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="flex flex-col md:flex-row gap-3">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          placeholder="PRIVATE NOTE: ONLY YOU CAN SEE THIS"
          aria-label={`Private note about ${crew.name}`}
          className="flex-1 p-3 bg-surface brutal-border text-white placeholder-muted font-mono text-[11px] tracking-widest outline-none focus:border-maritime transition-colors"
        />
        <button
          onClick={() => onSaveNote(crew.id, note)}
          disabled={!dirty}
          className="px-6 py-3 bg-maritime text-ink font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors disabled:opacity-40"
        >
          SAVE NOTE
        </button>
      </div>
    </div>
  );
}

export default function Hub() {
  const { user, role, captainStatus, canPostJobs } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as Tab | null;
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    if (tabParam && VALID_TABS.includes(tabParam)) return tabParam;
    return 'overview';
  });

  useEffect(() => {
    if (tabParam && VALID_TABS.includes(tabParam) && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };
  // Everything on this page comes from one loader, refreshed every 30 seconds and after each action.
  const hub = usePolling(async () => {
    if (!user) return null; // signed out: the page asks you to sign in, so there is nothing to load
    const [inbox, apps, saved, jobs, crew, savedCrew, reviews, reminders] = await Promise.all([
      api.get<{ messages: any[] }>('/api/messages/inbox'),
      api.get<{ messages: any[] }>('/api/messages/sent'),
      api.get<{ saved: any[] }>('/api/saved-jobs'),
      api.get<{ jobs: any[] }>('/api/me/jobs'),
      api.get<{ crew: any[] }>('/api/me/crew'),
      canPostJobs ? api.get<{ saved: any[] }>('/api/saved-crew') : Promise.resolve({ saved: [] as any[] }),
      api.get<MyReviews>('/api/reviews/mine').catch(() => null),
      api.get<RemindersData>('/api/reminders').catch(() => null),
    ]);
    let captains: any[] = [];
    let posts: any[] = [];
    let contact: any[] = [];
    if (role === 'admin') {
      [captains, posts, contact] = await Promise.all([
        api.get<{ captains: any[] }>('/api/admin/captains').then((d) => d.captains),
        api.get<{ posts: any[] }>('/api/admin/posts/pending').then((d) => d.posts),
        api.get<{ messages: any[] }>('/api/admin/contact').then((d) => d.messages),
      ]);
    }
    return { messages: inbox.messages, applications: apps.messages, saved: saved.saved, jobs: jobs.jobs, crew: crew.crew, savedCrew: savedCrew.saved, reviews, reminders, captains, posts, contact };
  }, user ? 30_000 : null, [user?.id, role, canPostJobs]);

  const messages = hub.data?.messages ?? [];
  const savedJobs = hub.data?.saved ?? [];
  const savedCrew = hub.data?.savedCrew ?? [];
  const myReviews = hub.data?.reviews ?? null;
  const myReminders = hub.data?.reminders ?? null;
  const remindersUrgent = urgentCount(myReminders);
  const reviewsToWrite = myReviews ? myReviews.toWrite.filter((t) => t.ready).length : 0;
  const mySent = hub.data?.applications ?? [];
  const myApplications = mySent.filter((m) => m.type === 'job_application');
  const myOffers = mySent.filter((m) => m.type === 'recruit_offer');
  const myPosts = { jobs: hub.data?.jobs ?? [], crew: hub.data?.crew ?? [] };
  const pendingPosts = hub.data?.posts ?? [];
  const pendingCaptains = hub.data?.captains ?? [];
  const contactMessages = hub.data?.contact ?? [];
  const loading = !!user && hub.loading && hub.data === null;

  // After any change, refetch this page and tell the header to refresh its unread badge.
  const refreshAll = async () => {
    await hub.reload();
    window.dispatchEvent(new CustomEvent('dockline:messages-changed'));
  };

  const handleDelete = async (id: string, collectionName: string = 'messages') => {
    const url =
      collectionName === 'jobs' ? `/api/jobs/${id}` :
      collectionName === 'crew' ? `/api/crew/${id}` :
      collectionName === 'saved-crew' ? `/api/saved-crew/${id}` :
      collectionName === 'posts' ? `/api/posts/${id}` :
      collectionName.endsWith('/saved_jobs') ? `/api/saved-jobs/${encodeURIComponent(id)}` :
      `/api/messages/${id}`;
    try {
      await api.del(url);
      await refreshAll();
    } catch (e) {
      console.error("Failed to delete", e);
      toast(`Couldn't delete that. ${friendlyError(e)}`, 'error');
    }
  };

  const setCrewListed = async (id: string, active: boolean) => {
    try {
      await api.post(`/api/crew/${id}/active`, { active });
      toast(active ? 'Your profile is listed again.' : 'Your profile is hidden from Find Crew. You can list it again any time.');
      await refreshAll();
    } catch (e) {
      toast(`Couldn't change that. ${friendlyError(e)}`, 'error');
    }
  };

  const saveCrewNote = async (id: string, note: string) => {
    try {
      await api.put(`/api/saved-crew/${id}`, { note });
      toast('Note saved.');
      await refreshAll();
    } catch (e) {
      toast(`Couldn't save that note. ${friendlyError(e)}`, 'error');
    }
  };

  const reviewCaptain = async (id: string, approve: boolean) => {
    try {
      await api.post(`/api/admin/captains/${id}/review`, { approve });
      await refreshAll();
    } catch (e) {
      console.error("Failed to review captain", e);
      toast(`Failed to update that captain application. ${friendlyError(e)}`, 'error');
    }
  };

  const approvePost = async (id: string) => {
    try {
      await api.post(`/api/admin/posts/${id}/approve`);
      await refreshAll();
    } catch (e) {
      console.error('Failed to approve', e);
      toast(`Failed to approve that post. ${friendlyError(e)}`, 'error');
    }
  };

  const setContactHandled = async (id: string, handled: boolean) => {
    try {
      await api.post(`/api/admin/contact/${id}/status`, { handled });
      await hub.reload();
    } catch (e) {
      toast(`Couldn't update that message. ${friendlyError(e)}`, 'error');
    }
  };

  const deleteContact = async (id: string) => {
    try {
      await api.del(`/api/admin/contact/${id}`);
      await hub.reload();
    } catch (e) {
      toast(`Couldn't delete that message. ${friendlyError(e)}`, 'error');
    }
  };

  const decide = async (id: string, status: string) => {
    try {
      await api.post(`/api/messages/${id}/status`, { status });
      await refreshAll();
    } catch (e) {
      toast(`Couldn't save that decision. ${friendlyError(e)}`, 'error');
    }
  };

  const setJobStatus = async (id: string, status: 'open' | 'filled' | 'closed') => {
    try {
      await api.post(`/api/jobs/${id}/status`, { status });
      toast(status === 'open' ? 'Your job is open for another 60 days.' : status === 'filled' ? 'Marked as filled. Applicants who were waiting have been told.' : 'Job closed.');
      await refreshAll();
    } catch (e) {
      toast(`Couldn't update that job. ${friendlyError(e)}`, 'error');
    }
  };

  const markAsRead = async (id: string, read: boolean) => {
    if (read) return;
    try {
      await api.post(`/api/messages/${id}/read`);
      await refreshAll();
    } catch (e) {
      console.error("Failed to mark as read", e);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
        <h1 className="text-4xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-6">LOGIN REQUIRED</h1>
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em]">Please sign in to view your hub.</p>
      </div>
    );
  }

  const unreadCount = messages.filter(m => !m.read).length;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 py-5 xl:py-12 w-full">
      <div className="flex flex-col xl:flex-row gap-4 xl:gap-12">
        {/* Sidebar / User Info */}
        <div className="xl:w-80 shrink-0">
          <div className="bg-ink brutal-border p-4 xl:p-6 xl:sticky xl:top-24">
            <div className="flex items-center gap-4 mb-3 xl:mb-8">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Avatar" className="w-12 h-12 object-cover brutal-border" />
              ) : (
                <div className="w-12 h-12 bg-surface brutal-border flex items-center justify-center">
                  <User className="h-6 w-6 text-muted" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-lg font-display uppercase text-white truncate">{user.displayName || 'Seafarer'}</h2>
                <div className="font-mono text-[9px] uppercase tracking-widest text-muted mt-1 truncate">
                  {user.email}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`px-2 py-0.5 border font-mono text-[8px] uppercase tracking-widest font-bold ${
                    role === 'admin' 
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' 
                      : role === 'captain' 
                      ? 'bg-amber-400/20 text-amber-300 border-amber-400/40' 
                      : 'bg-maritime/20 text-maritime border-maritime/40'
                  }`}>
                    {role ? role.toUpperCase() : 'CREW'}
                  </span>
                  {role === 'captain' && captainStatus === 'pending' && (
                    <span className="px-2 py-0.5 border border-amber-400/40 font-mono text-[8px] uppercase tracking-widest text-amber-300">
                      PENDING APPROVAL
                    </span>
                  )}
                  {role !== 'captain' && role !== 'admin' && (
                    <Link 
                      to="/register-captain"
                      className="text-[8px] font-mono uppercase tracking-widest text-white hover:text-maritime underline transition-colors"
                    >
                      UPGRADE
                    </Link>
                  )}
                </div>
              </div>
            </div>

            <nav className="flex gap-2 overflow-x-auto pb-1 xl:block xl:space-y-4 xl:overflow-visible">
              <button 
                onClick={() => handleTabChange('overview')}
                className={`shrink-0 xl:w-full flex items-center justify-between gap-3 px-3 py-2.5 xl:p-4 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${activeTab === 'overview' ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'}`}
              >
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4" />
                  <span>Overview</span>
                </div>
              </button>

              <button 
                onClick={() => handleTabChange('notifications')}
                className={`shrink-0 xl:w-full flex items-center justify-between gap-3 px-3 py-2.5 xl:p-4 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${activeTab === 'notifications' ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'}`}
              >
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4" />
                  <span>Notifications</span>
                </div>
                {unreadCount > 0 && <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[8px]">{unreadCount}</span>}
              </button>

              <button 
                onClick={() => handleTabChange('saved')}
                className={`shrink-0 xl:w-full flex items-center justify-between gap-3 px-3 py-2.5 xl:p-4 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${activeTab === 'saved' ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'}`}
              >
                <div className="flex items-center gap-3">
                  <Star className="h-4 w-4" />
                  <span>{canPostJobs ? 'Saved Jobs & Crew' : 'Saved Jobs'}</span>
                </div>
                <span className="text-[10px] opacity-70">{savedJobs.length + savedCrew.length}</span>
              </button>

              <button 
                onClick={() => handleTabChange('applications')}
                className={`shrink-0 xl:w-full flex items-center justify-between gap-3 px-3 py-2.5 xl:p-4 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${activeTab === 'applications' ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'}`}
              >
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4" />
                  <span>My Applications</span>
                </div>
                <span className="text-[10px] opacity-70">{myApplications.length}</span>
              </button>

              <button 
                onClick={() => handleTabChange('reviews')}
                className={`shrink-0 xl:w-full flex items-center justify-between gap-3 px-3 py-2.5 xl:p-4 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${activeTab === 'reviews' ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'}`}
              >
                <div className="flex items-center gap-3">
                  <Star className="h-4 w-4" />
                  <span>My Reviews</span>
                </div>
                {reviewsToWrite > 0 ? <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[8px]">{reviewsToWrite}</span> : <span className="text-[10px] opacity-70">{myReviews ? myReviews.about.length : 0}</span>}
              </button>

              <button 
                onClick={() => handleTabChange('reminders')}
                className={`shrink-0 xl:w-full flex items-center justify-between gap-3 px-3 py-2.5 xl:p-4 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${activeTab === 'reminders' ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'}`}
              >
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4" />
                  <span>Reminders</span>
                </div>
                {remindersUrgent > 0 ? <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[8px]">{remindersUrgent}</span> : <span className="text-[10px] opacity-70">{myReminders ? myReminders.upcoming.length : 0}</span>}
              </button>

              <button 
                onClick={() => handleTabChange('posts')}
                className={`shrink-0 xl:w-full flex items-center justify-between gap-3 px-3 py-2.5 xl:p-4 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${activeTab === 'posts' ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'}`}
              >
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4" />
                  <span>My Listings</span>
                </div>
                <span className="text-[10px] opacity-70">{myPosts.jobs.length + myPosts.crew.length}</span>
              </button>

              {role === 'admin' && (
                <button 
                  onClick={() => handleTabChange('admin')}
                  className={`shrink-0 xl:w-full flex items-center justify-between gap-3 px-3 py-2.5 xl:p-4 whitespace-nowrap font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${activeTab === 'admin' ? 'bg-maritime text-ink' : 'bg-surface text-white hover:bg-white hover:text-ink'}`}
                >
                  <div className="flex items-center gap-3">
                    <Shield className="h-4 w-4" />
                    <span>Admin Panel</span>
                  </div>
                  {pendingPosts.length + pendingCaptains.length > 0 && <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[8px]">{pendingPosts.length + pendingCaptains.length}</span>}
                </button>
              )}
            </nav>

            <div className="mt-3 pt-3 xl:mt-8 xl:pt-8 brutal-border-t border-muted/20 grid grid-cols-2 gap-2 xl:block xl:space-y-4">
              <Link to="/edit-profile" className="block w-full py-3 bg-ink text-center hover:bg-white hover:text-ink transition-colors brutal-border font-mono text-[10px] uppercase tracking-widest text-white">
                EDIT PROFILE
              </Link>
              {canPostJobs ? (
                <Link to="/post-job" className="block w-full py-3 bg-maritime text-ink font-bold text-center hover:bg-white transition-colors brutal-border font-mono text-[10px] uppercase tracking-widest">
                  POST A JOB
                </Link>
              ) : captainStatus === 'pending' ? (
                <div className="block w-full py-3 bg-ink text-center brutal-border font-mono text-[10px] uppercase tracking-widest text-amber-300">
                  CAPTAIN APPROVAL PENDING
                </div>
              ) : (
                <Link to="/register-captain" className="block w-full py-3 bg-maritime text-ink font-bold text-center hover:bg-white transition-colors brutal-border font-mono text-[10px] uppercase tracking-widest">
                  REGISTER AS CAPTAIN
                </Link>
              )}
              <Link to="/post-crew" className="block col-span-2 xl:col-span-1 w-full py-3 bg-ink text-center hover:bg-white hover:text-ink transition-colors brutal-border font-mono text-[10px] uppercase tracking-widest text-white">
                POST CREW PROFILE
              </Link>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4 xl:mb-8">
            <h1 className="text-3xl md:text-5xl font-display uppercase text-white tracking-tight leading-none bg-maritime text-ink inline-block px-4 py-2">
              {activeTab === 'overview' ? 'COMMAND CENTER' :
               activeTab === 'notifications' ? 'NOTIFICATIONS' : 
               activeTab === 'saved' ? (canPostJobs ? 'SAVED JOBS & CREW' : 'SAVED JOBS') : 
               activeTab === 'admin' ? 'ADMIN PANEL' :
               activeTab === 'applications' ? 'MY APPLICATIONS' : activeTab === 'reviews' ? 'MY REVIEWS' : activeTab === 'reminders' ? 'REMINDERS' : 'MY LISTINGS'}
            </h1>
          </div>

          <div className="space-y-6">
            {loading ? (
              <div className="text-muted font-mono text-xs uppercase tracking-widest">LOADING...</div>
            ) : (
                  <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <button onClick={() => handleTabChange('notifications')} className="bg-ink brutal-border p-6 hover:bg-surface transition-colors text-left flex flex-col justify-between h-32 group">
                          <div className="flex justify-between items-start w-full">
                            <span className="font-mono text-xs uppercase tracking-widest text-muted group-hover:text-white">Unread Messages</span>
                            <Mail className="h-4 w-4 text-maritime" />
                          </div>
                          <span className="font-display text-4xl text-white">{unreadCount}</span>
                       </button>
                       
                       <button onClick={() => handleTabChange('applications')} className="bg-ink brutal-border p-6 hover:bg-surface transition-colors text-left flex flex-col justify-between h-32 group">
                          <div className="flex justify-between items-start w-full">
                            <span className="font-mono text-xs uppercase tracking-widest text-muted group-hover:text-white">Active Applications</span>
                            <Clock className="h-4 w-4 text-maritime" />
                          </div>
                          <span className="font-display text-4xl text-white">{myApplications.length}</span>
                       </button>

                       <button onClick={() => handleTabChange('saved')} className="bg-ink brutal-border p-6 hover:bg-surface transition-colors text-left flex flex-col justify-between h-32 group">
                          <div className="flex justify-between items-start w-full">
                            <span className="font-mono text-xs uppercase tracking-widest text-muted group-hover:text-white">{canPostJobs ? 'Saved Jobs & Crew' : 'Saved Jobs'}</span>
                            <Star className="h-4 w-4 text-maritime" />
                          </div>
                          <span className="font-display text-4xl text-white">{savedJobs.length + savedCrew.length}</span>
                       </button>

                       <button onClick={() => handleTabChange('posts')} className="bg-ink brutal-border p-6 hover:bg-surface transition-colors text-left flex flex-col justify-between h-32 group">
                          <div className="flex justify-between items-start w-full">
                            <span className="font-mono text-xs uppercase tracking-widest text-muted group-hover:text-white">My Listings</span>
                            <Briefcase className="h-4 w-4 text-maritime" />
                          </div>
                          <span className="font-display text-4xl text-white">{myPosts.jobs.length + myPosts.crew.length}</span>
                       </button>
                    </div>
                  )}

                  {activeTab === 'notifications' && (
                    messages.length === 0 ? (
                      <div className="bg-ink brutal-border p-12 text-center">
                        <span className="text-muted font-mono text-xs uppercase tracking-widest">NO NOTIFICATIONS YET</span>
                      </div>
                    ) : (
                      messages.map(msg => (
                        <div 
                          key={msg.id} 
                          onMouseEnter={() => markAsRead(msg.id, msg.read)}
                          className={`bg-ink brutal-border p-6 transition-colors ${!msg.read ? 'border-maritime/50 shadow-[0_0_15px_rgba(45,212,191,0.1)]' : ''}`}
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                              {msg.type === 'job_application' ? (
                                <div className="bg-maritime text-ink p-2 brutal-border">
                                  <Briefcase className="h-4 w-4" />
                                </div>
                              ) : msg.type === 'recruit_offer' ? (
                                <div className="bg-white text-ink p-2 brutal-border">
                                  <MapPin className="h-4 w-4" />
                                </div>
                              ) : (
                                <div className="bg-surface text-white p-2 brutal-border">
                                  <Mail className="h-4 w-4" />
                                </div>
                              )}
                              <div>
                                <div className="font-mono text-[10px] uppercase tracking-widest text-muted">
                                  {msg.type === 'job_application' ? 'NEW JOB APPLICATION' : msg.type === 'recruit_offer' ? 'RECRUITMENT OFFER' : 'MESSAGE'}
                                </div>
                                <h3 className="text-xl font-display uppercase text-white mt-1">
                                  FROM: {msg.fromName}
                                </h3>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-4">
                              {msg.timestamp && (
                                <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
                                  {formatDistanceToNow(new Date(msg.timestamp), { addSuffix: true })}
                                </span>
                              )}
                              <button 
                                onClick={() => handleDelete(msg.id)}
                                className="text-muted hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {msg.type === 'recruit_offer' && msg.boatName && (
                            <div className="bg-surface/60 brutal-border p-3 mb-3 font-mono text-xs text-maritime uppercase tracking-wider flex items-center gap-4">
                              <span>VESSEL: <strong className="text-white">F/V {msg.boatName}</strong></span>
                              {msg.position && <span>ROLE: <strong className="text-white">{msg.position}</strong></span>}
                            </div>
                          )}

                          {msg.type === 'job_application' && (msg.jobTitle || msg.experience) && (
                            <div className="bg-surface/60 brutal-border p-3 mb-3 font-mono text-xs text-maritime uppercase tracking-wider flex flex-wrap gap-x-6 gap-y-1">
                              {msg.jobTitle && (
                                <span>FOR: <strong className="text-white">{msg.jobTitle}{msg.boatName ? ` · F/V ${msg.boatName}` : ''}</strong></span>
                              )}
                              {msg.experience && <span>EXPERIENCE: <strong className="text-white">{msg.experience}</strong></span>}
                            </div>
                          )}

                          <div className="flex items-center gap-3 mb-3">
                            <StatusBadge status={msg.status} />
                            {msg.type === 'job_application' && msg.jobId && (
                              <Link to={`/jobs?job=${msg.jobId}`} className="font-mono text-[10px] uppercase tracking-widest text-muted hover:text-white underline underline-offset-4">VIEW THE JOB</Link>
                            )}
                          </div>
                          <p className="text-neutral-300 font-sans text-sm whitespace-pre-wrap mb-4">{msg.message}</p>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <DecisionButtons type={msg.type} status={msg.status} onChange={(st) => decide(msg.id, st)} />
                            {msg.fromEmail && (
                              <a
                                href={`mailto:${msg.fromEmail}?subject=Re: Commercial Fishing Inquiry (${msg.type === 'recruit_offer' ? 'Recruitment Offer' : 'Application'})`}
                                className="font-mono text-[10px] uppercase tracking-widest text-muted hover:text-white underline underline-offset-4 normal-case"
                              >
                                or email {msg.fromEmail}
                              </a>
                            )}
                          </div>
                          <ReplyThread messageId={msg.id} count={msg.replyCount} unread={msg.unreadReplies} onSeen={refreshAll} />
                        </div>
                      ))
                    )
                  )}

                  {activeTab === 'saved' && (
                    <div className="space-y-4">
                      {canPostJobs && <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest">SAVED JOBS ({savedJobs.length})</h3>}
                      {savedJobs.length === 0 ? (
                      <div className="bg-ink brutal-border p-12 text-center">
                        <span className="text-muted font-mono text-xs uppercase tracking-widest">NO SAVED JOBS</span>
                      </div>
                    ) : (
                      savedJobs.map(job => (
                        <div key={job.id} className="bg-ink brutal-border p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                          <div>
                            <h3 className="text-2xl font-display uppercase text-white mb-2">{job.title}</h3>
                            <div className="font-mono text-[10px] uppercase tracking-widest text-muted">
                              F/V {job.boatName} • {job.pay}
                            </div>
                          </div>
                          <div className="flex gap-4 w-full md:w-auto">
                            <Link to={`/jobs?job=${job.id}`} className="flex-1 md:flex-none bg-surface text-white px-6 py-3 font-mono text-[10px] uppercase tracking-widest brutal-border hover:bg-white hover:text-ink transition-colors text-center">VIEW JOB</Link>
                            <button 
                              onClick={() => handleDelete(job.id, `users/${user.uid}/saved_jobs`)}
                              className="p-3 brutal-border bg-ink text-muted hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
{canPostJobs && (
                        <>
                          <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest pt-6">SAVED CREW ({savedCrew.length})</h3>
                          {savedCrew.length === 0 ? (
                            <div className="bg-ink brutal-border p-12 text-center">
                              <span className="text-muted font-mono text-xs uppercase tracking-widest">NO SAVED CREW. USE SAVE ON ANY PROFILE IN CAPTAINS: FIND CREW.</span>
                            </div>
                          ) : (
                            savedCrew.map(c => (
                              <SavedCrewCard key={c.id} crew={c} onSaveNote={saveCrewNote} onRemove={(id) => handleDelete(id, 'saved-crew')} />
                            ))
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {activeTab === 'reminders' && (
                    myReminders ? <RemindersPanel data={myReminders} reload={refreshAll} /> : <div className="bg-ink brutal-border p-8 text-center"><span className="text-muted font-mono text-xs uppercase tracking-widest">REMINDERS COULD NOT BE LOADED</span></div>
                  )}

                  {activeTab === 'reviews' && (
                    myReviews ? <ReviewsPanel data={myReviews} reload={refreshAll} /> : <div className="bg-ink brutal-border p-8 text-center"><span className="text-muted font-mono text-xs uppercase tracking-widest">REVIEWS COULD NOT BE LOADED</span></div>
                  )}

                  {activeTab === 'applications' && (
                    myApplications.length === 0 ? (
                      <div className="bg-ink brutal-border p-12 text-center">
                        <span className="text-muted font-mono text-xs uppercase tracking-widest">NO APPLICATIONS SENT</span>
                      </div>
                    ) : (
                      myApplications.map(app => (
                        <div key={app.id} className="bg-ink brutal-border p-6">
                           <div className="flex justify-between items-start mb-4">
                              <div>
                                <div className="font-mono text-[10px] uppercase tracking-widest text-maritime mb-1">SENT APPLICATION</div>
                                <h3 className="text-xl font-display uppercase text-white">CAPT. {app.toName}</h3>
                                {app.jobTitle && <div className="font-mono text-[10px] uppercase tracking-widest text-muted mt-1">FOR: {app.jobTitle}</div>}
                              </div>
                              <div className="font-mono text-[10px] uppercase tracking-widest text-muted">
                                {formatDistanceToNow(new Date(app.timestamp), { addSuffix: true })}
                              </div>
                           </div>
                           <div className="brutal-border bg-surface p-4 mb-4">
                              <p className="text-neutral-400 text-xs font-sans italic opacity-70">" {app.message} "</p>
                           </div>
                           <div className="flex flex-wrap justify-between items-center gap-3 text-[10px] font-mono uppercase tracking-widest">
                              <StatusBadge status={app.status} waiting />
                              {app.jobId && (
                                <Link to={`/jobs?job=${app.jobId}`} className="text-white underline underline-offset-4 hover:text-maritime">VIEW THE JOB</Link>
                              )}
                           </div>
                           <ReplyThread messageId={app.id} count={app.replyCount} unread={app.unreadReplies} onSeen={refreshAll} />
                        </div>
                      ))
                    )
                  )}

                  {activeTab === 'applications' && myOffers.length > 0 && (
                    <section className="space-y-4 pt-4">
                      <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest">CREW OFFERS I SENT ({myOffers.length})</h3>
                      {myOffers.map(offer => (
                        <div key={offer.id} className="bg-ink brutal-border p-6">
                          <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                            <div>
                              <div className="font-mono text-[10px] uppercase tracking-widest text-maritime mb-1">OFFER • F/V {offer.boatName}{offer.position ? ` • ${offer.position}` : ''}</div>
                              <h3 className="text-xl font-display uppercase text-white">TO: {offer.toName}</h3>
                            </div>
                            <div className="font-mono text-[10px] uppercase tracking-widest text-muted">
                              {formatDistanceToNow(new Date(offer.timestamp), { addSuffix: true })}
                            </div>
                          </div>
                          <div className="brutal-border bg-surface p-4 mb-4">
                            <p className="text-neutral-400 text-xs font-sans italic opacity-70">" {offer.message} "</p>
                          </div>
                          <StatusBadge status={offer.status} waiting />
                          <ReplyThread messageId={offer.id} count={offer.replyCount} unread={offer.unreadReplies} onSeen={refreshAll} />
                        </div>
                      ))}
                    </section>
                  )}

                  {activeTab === 'posts' && (
                    <div className="space-y-8">
                       <section>
                          <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-4">MY JOB POSTS ({myPosts.jobs.length})</h3>
                          {myPosts.jobs.length === 0 ? (
                            <div className="bg-ink brutal-border p-8 border-dashed border-muted/50 text-center">
                              <span className="text-muted font-mono text-[10px] uppercase tracking-widest">NO JOBS POSTED</span>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {myPosts.jobs.map(job => (
                                <div key={job.id} className="bg-ink brutal-border p-6 flex flex-col gap-5">
                                  <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                                    <div>
                                      <div className="flex flex-wrap items-center gap-3 mb-2">
                                        <span className={`inline-block border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest font-bold ${job.status === 'open' ? 'border-emerald-400 text-emerald-300' : 'border-white/30 text-muted'}`}>
                                          {JOB_STATUS_LABEL[job.status] ?? job.status}
                                        </span>
                                        {job.status === 'open' && job.expiresAt && (
                                          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
                                            LAPSES {formatDistanceToNow(new Date(job.expiresAt), { addSuffix: true })}
                                          </span>
                                        )}
                                      </div>
                                      <h4 className="text-xl font-display uppercase text-white">{job.title}</h4>
                                      <div className="font-mono text-[10px] uppercase tracking-widest text-muted mt-1">
                                        F/V {job.boatName} • POSTED {new Date(job.postedAt).toLocaleDateString()}
                                      </div>
                                    </div>
                                    <button
                                      onClick={() => handleTabChange('notifications')}
                                      className="brutal-border bg-surface px-5 py-3 text-center hover:bg-white hover:text-ink text-white transition-colors"
                                      title="See the applications in your notifications"
                                    >
                                      <span className="block font-display text-3xl leading-none">{job.applicants ?? 0}</span>
                                      <span className="font-mono text-[9px] uppercase tracking-widest">{job.applicants === 1 ? 'APPLICANT' : 'APPLICANTS'}</span>
                                    </button>
                                  </div>
                                  <div className="flex flex-wrap gap-3">
                                    <Link to={`/post-job?edit=${job.id}`} className="brutal-border bg-surface text-white px-4 py-3 font-mono text-[10px] uppercase tracking-widest hover:bg-white hover:text-ink transition-colors">EDIT</Link>
                                    <Link to={`/jobs?job=${job.id}`} className="brutal-border bg-surface text-white px-4 py-3 font-mono text-[10px] uppercase tracking-widest hover:bg-white hover:text-ink transition-colors">VIEW</Link>
                                    {job.status === 'open' ? (
                                      <>
                                        <button onClick={() => setJobStatus(job.id, 'filled')} className="bg-maritime text-ink px-4 py-3 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors">MARK FILLED</button>
                                        <button onClick={() => setJobStatus(job.id, 'closed')} className="brutal-border bg-ink text-muted hover:text-white px-4 py-3 font-mono text-[10px] uppercase tracking-widest transition-colors">CLOSE</button>
                                      </>
                                    ) : (
                                      <button onClick={() => setJobStatus(job.id, 'open')} className="bg-maritime text-ink px-4 py-3 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors">
                                        {job.status === 'expired' ? 'RENEW FOR 60 DAYS' : 'REOPEN'}
                                      </button>
                                    )}
                                    {job.status === 'open' && (
                                      <button onClick={() => setJobStatus(job.id, 'open')} className="brutal-border bg-ink text-muted hover:text-white px-4 py-3 font-mono text-[10px] uppercase tracking-widest transition-colors" title="Keep it listed another 60 days">RENEW</button>
                                    )}
                                    <button
                                      onClick={() => { if (window.confirm('Delete this job? Applications you already received stay in your notifications. This cannot be undone.')) handleDelete(job.id, 'jobs'); }}
                                      className="p-3 brutal-border bg-ink text-muted hover:text-red-500 transition-colors ml-auto font-mono text-[10px] uppercase tracking-widest"
                                    >
                                      DELETE <Trash2 className="inline ml-1 h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                       </section>

                       <section>
                          <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-4">CREW PROFILE ({myPosts.crew.length})</h3>
                          {myPosts.crew.length === 0 ? (
                            <div className="bg-ink brutal-border p-8 border-dashed border-muted/50 text-center">
                               <span className="text-muted font-mono text-[10px] uppercase tracking-widest">NO ACTIVE PROFILE</span>
                            </div>
                          ) : (
                            <div className="space-y-4">
                                {myPosts.crew.map(crew => (
                                  <div key={crew.id} className="bg-ink brutal-border p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                                    <div className="flex items-center gap-4">
                                      <div className="h-10 w-10 brutal-border bg-surface flex items-center justify-center font-display text-white">
                                        {crew.avatar ? <img src={crew.avatar} alt="Me" className="w-full h-full object-cover" /> : crew.name.charAt(0)}
                                      </div>
                                      <div>
                                        <h4 className="text-xl font-display uppercase text-white">
                                          {crew.name}
                                          {!crew.isActive && <span className="ml-3 align-middle border border-amber-400/50 text-amber-300 px-2 py-0.5 font-mono text-[9px] tracking-widest">HIDDEN</span>}
                                        </h4>
                                        <div className="font-mono text-[10px] uppercase tracking-widest text-muted mt-1">
                                          {crew.experience} EXP • {crew.location}
                                          {crew.updatedAt && <> • UPDATED {formatDistanceToNow(new Date(crew.updatedAt), { addSuffix: true })}</>}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex flex-wrap items-stretch gap-4">
                                       <Link
                                        to={`/post-crew?edit=${crew.id}`}
                                        className="p-3 brutal-border bg-maritime text-ink hover:bg-white transition-colors font-mono text-[10px] uppercase tracking-widest font-bold"
                                      >
                                        EDIT
                                      </Link>
                                       <button
                                        onClick={() => setCrewListed(crew.id, !crew.isActive)}
                                        className="p-3 brutal-border bg-ink text-white hover:bg-white hover:text-ink transition-colors font-mono text-[10px] uppercase tracking-widest"
                                        title={crew.isActive ? 'Hide your profile from Find Crew without deleting it' : 'Show your profile in Find Crew again'}
                                      >
                                        {crew.isActive ? 'HIDE' : 'LIST AGAIN'}
                                      </button>
                                       <Link 
                                        to={`/crew?id=${crew.id}`}
                                        className="p-3 brutal-border bg-ink text-white hover:bg-maritime hover:text-ink transition-colors font-mono text-[10px] uppercase tracking-widest"
                                      >
                                        VIEW
                                      </Link>
                                       <button 
                                        onClick={() => { if (window.confirm('Delete this profile? Captains who saved you will no longer see it. This cannot be undone. (To pause it instead, use Hide.)')) handleDelete(crew.id, 'crew'); }}
                                        className="p-3 brutal-border bg-ink text-muted hover:text-red-500 transition-colors font-mono text-[10px] uppercase tracking-widest"
                                      >
                                        DELETE <Trash2 className="inline ml-1 h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          )}
                       </section>
                    </div>
                  )}

                  {activeTab === 'admin' && role === 'admin' && (
                    <div className="space-y-8">
                       <section>
                          <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-4">CAPTAIN APPLICATIONS ({pendingCaptains.length})</h3>
                          {pendingCaptains.length === 0 ? (
                            <div className="bg-ink brutal-border p-8 border-dashed border-muted/50 text-center">
                              <span className="text-muted font-mono text-[10px] uppercase tracking-widest">NO CAPTAINS AWAITING APPROVAL</span>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {pendingCaptains.map(c => (
                                <div key={c.id} className="bg-ink brutal-border p-6 flex flex-col gap-4">
                                  <div className="space-y-1 font-mono text-[10px] uppercase tracking-widest">
                                    <div className="text-white text-sm font-display tracking-wide">{c.name}</div>
                                    <div className="text-muted">{c.email}{c.phone ? ` • ${c.phone}` : ''}</div>
                                    {c.boatName && <div className="text-muted">VESSEL: <span className="text-white">{c.boatName}</span></div>}
                                    {c.experience && <div className="text-muted">EXPERIENCE: <span className="text-white">{c.experience}</span></div>}
                                    {c.certifications && <div className="text-muted">CERTIFICATIONS: <span className="text-white">{c.certifications}</span></div>}
                                    {c.createdAt && <div className="text-muted">APPLIED: {new Date(c.updatedAt || c.createdAt).toLocaleDateString()}</div>}
                                  </div>
                                  <div className="flex gap-4">
                                    <button
                                      onClick={() => reviewCaptain(c.id, true)}
                                      className="flex-1 bg-maritime text-ink px-6 py-3 font-mono text-[10px] uppercase tracking-widest brutal-border hover:bg-white hover:text-ink transition-colors text-center font-bold"
                                    >
                                      APPROVE CAPTAIN <CheckCircle className="inline ml-1 h-3 w-3" />
                                    </button>
                                    <button
                                      onClick={() => reviewCaptain(c.id, false)}
                                      className="flex-1 p-3 brutal-border bg-ink text-muted hover:text-red-500 transition-colors font-mono text-[10px] uppercase tracking-widest text-center"
                                    >
                                      REJECT <Trash2 className="inline ml-1 h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                       </section>
                       <section>
                          <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-4">PENDING POSTS ({pendingPosts.length})</h3>
                          {pendingPosts.length === 0 ? (
                            <div className="bg-ink brutal-border p-8 border-dashed border-muted/50 text-center">
                              <span className="text-muted font-mono text-[10px] uppercase tracking-widest">NO PENDING POSTS</span>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {pendingPosts.map(post => (
                                <div key={post.id} className="bg-ink brutal-border p-6 flex flex-col gap-4">
                                  <div>
                                    <div className="font-mono text-[10px] uppercase tracking-widest text-muted mb-1">
                                      FROM: {post.authorName} • {new Date(post.postedAt).toLocaleDateString()}
                                    </div>
                                    <p className="text-white font-sans text-sm">{post.content}</p>
                                    {post.imageUrl && (
                                      <img src={post.imageUrl} alt="Post" className="mt-4 max-h-64 object-cover brutal-border" />
                                    )}
                                  </div>
                                  <div className="flex gap-4">
                                     <button 
                                      onClick={() => approvePost(post.id)}
                                      className="flex-1 bg-maritime text-ink px-6 py-3 font-mono text-[10px] uppercase tracking-widest brutal-border hover:bg-white hover:text-ink transition-colors text-center font-bold"
                                    >
                                      APPROVE <CheckCircle className="inline ml-1 h-3 w-3" />
                                    </button>
                                     <button 
                                      onClick={() => handleDelete(post.id, 'posts')}
                                      className="flex-1 p-3 brutal-border bg-ink text-muted hover:text-red-500 transition-colors font-mono text-[10px] uppercase tracking-widest text-center"
                                    >
                                      REJECT / DELETE <Trash2 className="inline ml-1 h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                       </section>
                       <section>
                          <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-4">
                            MESSAGES &amp; REPORTS ({contactMessages.filter((m) => m.status === 'new').length} NEW)
                          </h3>
                          {contactMessages.length === 0 ? (
                            <div className="bg-ink brutal-border p-8 border-dashed border-muted/50 text-center">
                              <span className="text-muted font-mono text-[10px] uppercase tracking-widest">NOTHING IN THE INBOX</span>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {contactMessages.map((m) => (
                                <div key={m.id} className={`bg-ink brutal-border p-6 flex flex-col gap-3 ${m.status === 'handled' ? 'opacity-60' : ''}`}>
                                  <div className="flex flex-wrap justify-between gap-2 font-mono text-[10px] uppercase tracking-widest">
                                    <span className={m.topic === 'report' ? 'text-red-400' : 'text-maritime'}>
                                      {m.topic === 'report' ? 'REPORTED POST' : m.topic}
                                    </span>
                                    <span className="text-muted">{formatDistanceToNow(new Date(m.createdAt), { addSuffix: true })}</span>
                                  </div>
                                  <div className="font-mono text-[10px] uppercase tracking-widest text-white">
                                    {m.name} • <a href={`mailto:${m.email}`} className="text-maritime underline underline-offset-2 hover:text-white normal-case">{m.email}</a>
                                  </div>
                                  <p className="text-neutral-300 font-sans text-sm whitespace-pre-wrap break-words">{m.message}</p>
                                  <div className="flex flex-wrap gap-3">
                                    {m.topic === 'report' && m.reference && (
                                      <Link to={`/the-loop?post=${m.reference}`} className="brutal-border bg-surface text-white px-4 py-2 font-mono text-[10px] uppercase tracking-widest hover:bg-white hover:text-ink transition-colors">
                                        VIEW POST
                                      </Link>
                                    )}
                                    <button
                                      onClick={() => setContactHandled(m.id, m.status !== 'handled')}
                                      className="brutal-border bg-maritime text-ink px-4 py-2 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors"
                                    >
                                      {m.status === 'handled' ? 'REOPEN' : 'MARK HANDLED'}
                                    </button>
                                    <button
                                      onClick={() => deleteContact(m.id)}
                                      className="brutal-border bg-ink text-muted hover:text-red-500 px-4 py-2 font-mono text-[10px] uppercase tracking-widest transition-colors"
                                    >
                                      DELETE <Trash2 className="inline ml-1 h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                       </section>
                       <AdminFacilities />
                       <AdminPeople />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
