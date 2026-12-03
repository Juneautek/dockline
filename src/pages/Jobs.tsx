import { RatingLink } from '../components/Reviews';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { harbors, Job, jobs, withSamples } from '../data';
import { Star } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { requestSignIn } from '../lib/session';
import { api } from '../lib/api';
import { usePolling } from '../lib/hooks';
import { playRadioClick, playSonarPing } from '../utils/audio';
import CaptainPhone from '../components/CaptainPhone';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';
import { GEARS, POSITIONS } from '../lib/jobOptions';
import JobAlerts from '../components/JobAlerts';

export default function Jobs() {
  // Rows are two lines until opened: the facts that decide whether to look closer, then a Details button for the rest.
  const [openRows, setOpenRows] = useState<Set<string>>(new Set());
  const toggleRow = (id: string) => setOpenRows((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const [searchParams] = useSearchParams();
  const harborParam = searchParams.get('harbor');
  const { user } = useAuth();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedHarbor, setSelectedHarbor] = useState<string>('all');
  const [positionFilter, setPositionFilter] = useState('all');
  const [gearFilter, setGearFilter] = useState('all');
  const [sort, setSort] = useState<'newest' | 'start'>('newest');
  const [linkedJob, setLinkedJob] = useState<Job | null>(null);

  const [applyingTo, setApplyingTo] = useState<Job | null>(null);
  const [applyForm, setApplyForm] = useState({ name: '', experience: '', message: '' });
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [savedJobs, setSavedJobs] = useState<Set<string>>(new Set());
  const [appliedJobs, setAppliedJobs] = useState<Set<string>>(new Set());
  const [crewProfile, setCrewProfile] = useState<any>(null);
  const [skillMatch, setSkillMatch] = useState<Record<string, string[]>>({});

  // Job listings: loaded now and refreshed every 30 seconds. Built-in examples only appear while there are few real listings.
  const jobsFeed = usePolling(() => api.get<{ jobs: Job[] }>('/api/jobs'), 30_000);
  const jobsLoaded = !jobsFeed.loading || jobsFeed.data !== null || jobsFeed.error !== null;
  const jobParam = searchParams.get('job');
  // A shared or Hub link can point at a job that has since been filled, closed or lapsed. It isn't in the public list, so fetch it.
  useEffect(() => {
    setLinkedJob(null);
    if (!jobParam || jobParam.startsWith('sample-')) return;
    let cancelled = false;
    api.get<{ job: Job }>(`/api/jobs/${encodeURIComponent(jobParam)}`)
      .then((d) => { if (!cancelled) setLinkedJob(d.job); }).catch(() => {});
    return () => { cancelled = true; };
  }, [jobParam]);
  const listed: Job[] = jobsFeed.data ? withSamples(jobsFeed.data.jobs, jobs) : jobsFeed.error ? jobs : [];
  const fbJobs: Job[] = linkedJob && !listed.some((j) => j.id === linkedJob.id) ? [linkedJob, ...listed] : listed;

  // This user's own state: saved jobs, jobs already applied to, and their crew profile (for the skills match).
  useEffect(() => {
    if (!user) {
      setSavedJobs(new Set());
      setAppliedJobs(new Set());
      setCrewProfile(null);
      return;
    }
    let cancelled = false;
    api.get<{ saved: { id: string }[] }>('/api/saved-jobs')
      .then((d) => { if (!cancelled) setSavedJobs(new Set(d.saved.map((x) => x.id))); }).catch(() => {});
    api.get<{ appliedJobIds: string[] }>('/api/me/summary')
      .then((d) => { if (!cancelled) setAppliedJobs(new Set(d.appliedJobIds)); }).catch(() => {});
    api.get<{ crew: any[] }>('/api/me/crew')
      .then((d) => { if (!cancelled) setCrewProfile(d.crew[0] ?? null); }).catch(() => {});
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (harborParam) {
      setSelectedHarbor(harborParam);
    }
  }, [harborParam]);

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsConfirming(true);
  };

  const confirmApply = async () => {
    if (!user || !applyingTo) return;
    setIsSubmitting(true);
    
    try {
      await api.post('/api/messages', {
        type: 'job_application',
        jobId: applyingTo.id,
        name: applyForm.name,
        experience: applyForm.experience,
        message: applyForm.message,
      });
      setAppliedJobs((prev) => new Set(prev).add(applyingTo.id));
      
      setIsSubmitting(false);
      setIsSuccess(true);
      playSonarPing();
      setTimeout(() => {
        setIsSuccess(false);
        setIsConfirming(false);
        setApplyingTo(null);
        setApplyForm({ name: '', experience: '', message: '' });
      }, 2000);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
      toast(`Failed to send application. ${friendlyError(err)}`, 'error');
    }
  };

  const cancelApply = () => {
    setIsConfirming(false);
  };

  const toggleSaveJob = async (job: Job) => {
    playRadioClick();
    if (!user) {
      requestSignIn();
      return;
    }
    const wasSaved = savedJobs.has(job.id);
    setSavedJobs((prev) => {
      const next = new Set(prev);
      if (wasSaved) next.delete(job.id); else next.add(job.id);
      return next;
    });
    try {
      if (wasSaved) await api.del(`/api/saved-jobs/${encodeURIComponent(job.id)}`);
      else await api.put(`/api/saved-jobs/${encodeURIComponent(job.id)}`, { title: job.title, boatName: job.boatName, pay: job.pay });
    } catch (err) {
      setSavedJobs((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.add(job.id); else next.delete(job.id);
        return next;
      });
      toast(`Couldn't update your saved jobs. ${friendlyError(err)}`, 'error');
    }
  };

  const filteredJobs = fbJobs.filter(job => {
    if (jobParam) {
      return job.id === jobParam;
    }

    const matchesSearch = job.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          job.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          job.boatName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesHarbor = selectedHarbor === 'all' || job.harborId === selectedHarbor;
    const matchesPosition = positionFilter === 'all' || job.position === positionFilter;
    const matchesGear = gearFilter === 'all' || job.gear === gearFilter;
    return matchesSearch && matchesHarbor && matchesPosition && matchesGear;
  });
  // Soonest start first: jobs with a start date, earliest first, then the rest by date posted.
  if (sort === 'start') {
    filteredJobs.sort((a, b) => (a.seasonStart || '9999').localeCompare(b.seasonStart || '9999') || b.postedAt.localeCompare(a.postedAt));
  }

  // Not a score: just the skills from your crew profile that this listing actually mentions.
  const checkSkills = (job: Job) => {
    if (!crewProfile) {
      toast("Create a crew profile first, then you can compare your skills with a listing.");
      return;
    }
    const text = `${job.title} ${job.description}`.toLowerCase();
    const found = ((crewProfile.skills || []) as string[]).filter((skill) => skill && text.includes(skill.toLowerCase()));
    setSkillMatch((prev) => ({ ...prev, [job.id]: found }));
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 py-8 w-full">
      <div className="flex flex-row justify-between items-end mb-3 gap-3 brutal-border-b pb-3">
        <div>
          <h1 className="text-4xl md:text-5xl font-display uppercase text-white tracking-tight leading-none">FIND A BOAT</h1>
          <p className="hidden sm:block text-maritime font-mono text-xs uppercase tracking-[0.2em] mt-2">Browse open positions. Captains with real reviews show their rating.</p>
        </div>
        <div className="flex gap-4">
          {user ? (
            <Link to="/post-job" className="bg-maritime text-ink px-4 sm:px-8 py-2.5 sm:py-4 font-mono text-[10px] sm:text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white text-center">
              CAPTAINS:<br/>POST A JOB
            </Link>
          ) : (
            <button onClick={requestSignIn} className="bg-maritime text-ink px-4 sm:px-8 py-2.5 sm:py-4 font-mono text-[10px] sm:text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white text-center">
              CAPTAINS:<br/>LOGIN TO POST
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col brutal-border mb-3 bg-surface">
        {searchParams.get('job') ? (
          <div className="p-4 flex items-center justify-between bg-maritime/10">
            <span className="font-mono text-xs uppercase tracking-widest text-white">VIEWING SPECIFIC JOB LISTING</span>
            <Link to="/jobs" className="bg-maritime text-ink px-4 py-2 font-mono text-[10px] uppercase font-bold hover:bg-white transition-colors">VIEW ALL JOBS</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:flex md:flex-row">
            <div className="flex-1 col-span-2 brutal-border-b md:brutal-border-b-0 md:brutal-border-r">
              <input
                type="text"
                placeholder="SEARCH BY TITLE, BOAT, OR KEYWORD..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-3 bg-transparent text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:bg-ink transition-colors"
              />
            </div>
            <div className="md:w-96 col-span-2 md:brutal-border-r brutal-border-b md:brutal-border-b-0">
              <select
                value={selectedHarbor}
                onChange={(e) => setSelectedHarbor(e.target.value)}
                className="w-full p-3 bg-transparent text-white font-mono text-xs uppercase tracking-widest outline-none appearance-none cursor-pointer hover:bg-ink transition-colors [&>option]:bg-ink"
              >
                <option value="all">ALL HARBORS</option>
                {harbors.map(h => (
                  <option key={h.id} value={h.id}>{h.name}, {h.state}</option>
                ))}
              </select>
            </div>
            <div className="md:w-56 brutal-border-b md:brutal-border-b-0 md:brutal-border-r">
              <select aria-label="Position" value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)}
                className="w-full p-3 bg-transparent text-white font-mono text-xs uppercase tracking-widest outline-none appearance-none cursor-pointer hover:bg-ink transition-colors [&>option]:bg-ink">
                <option value="all">ANY POSITION</option>
                {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="md:w-48 brutal-border-b md:brutal-border-b-0 md:brutal-border-r">
              <select aria-label="Gear" value={gearFilter} onChange={(e) => setGearFilter(e.target.value)}
                className="w-full p-3 bg-transparent text-white font-mono text-xs uppercase tracking-widest outline-none appearance-none cursor-pointer hover:bg-ink transition-colors [&>option]:bg-ink">
                <option value="all">ANY GEAR</option>
                {GEARS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="md:w-48 col-span-2 md:col-span-1">
              <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as 'newest' | 'start')}
                className="w-full p-3 bg-transparent text-white font-mono text-xs uppercase tracking-widest outline-none appearance-none cursor-pointer hover:bg-ink transition-colors [&>option]:bg-ink">
                <option value="newest">NEWEST FIRST</option>
                <option value="start">SOONEST START</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {!searchParams.get('job') && (
        <JobAlerts signedIn={!!user} filters={{ keyword: searchTerm, harborId: selectedHarbor === 'all' ? '' : selectedHarbor, position: positionFilter === 'all' ? '' : positionFilter, gear: gearFilter === 'all' ? '' : gearFilter }}
          onApply={(f) => { setSearchTerm(f.keyword); setSelectedHarbor(f.harborId); setPositionFilter(f.position); setGearFilter(f.gear); }} />
      )}

      {/* Job List */}
      <div className="flex flex-col">
        {filteredJobs.length > 0 ? (
          filteredJobs.map((job, index) => {
            const harbor = harbors.find(h => h.id === job.harborId);
            const open = openRows.has(job.id) || searchParams.get('job') === job.id;
            const facts = [
              job.position, job.fishery, job.gear,
              job.seasonStart && `Starts ${new Date(`${job.seasonStart}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
              job.tripLength && `Trips ${job.tripLength}`,
              (job.openings ?? 1) > 1 ? `${job.openings} openings` : '',
            ].filter(Boolean) as string[];
            return (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="data-row py-2.5 flex flex-col lg:flex-row gap-2 lg:gap-5 group"
              >
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1">
                    <h2 className="text-xl md:text-2xl font-display uppercase text-white leading-tight group-hover:text-maritime transition-colors">{job.title}</h2>
                    <span className="bg-white text-ink px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest whitespace-nowrap w-fit">
                      {job.pay}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted mb-1.5 font-mono uppercase tracking-widest">
                    <div className="text-white">
                      F/V {job.boatName}
                    </div>
                    {job.isSample && (
                      <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest font-bold">EXAMPLE</span>
                    )}
                    <div>
                      LOC: {harbor ? (
                        <Link to={`/map?harbor=${harbor.id}`} className="underline underline-offset-4 hover:text-maritime transition-colors" title="See this port on the map">
                          {harbor.name}, {harbor.state}
                        </Link>
                      ) : 'UNKNOWN PORT'}
                    </div>
                    <div>
                      POSTED: {new Date(job.postedAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-300">CAPT. {job.captainName}</span>
                      <RatingLink rating={job.captainRating || 0} count={job.captainReviews || 0} userId={job.authorId} name={job.captainName} example={job.isSample} />
                    </div>
                  </div>
                  {facts.length > 0 && !open && <p className="font-mono text-[10px] uppercase tracking-widest text-neutral-300 mb-1">{facts.join(' • ')}</p>}
                  
                  {job.status && job.status !== 'open' && (
                    <div role="status" className="mb-2 border border-amber-400/40 bg-amber-400/10 px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-amber-200 max-w-4xl">
                      {job.status === 'filled' ? 'THIS POSITION HAS BEEN FILLED.' : job.status === 'expired' ? 'THIS LISTING HAS LAPSED. THE POSITION MAY STILL BE OPEN: ASK THE CAPTAIN.' : 'THIS LISTING IS CLOSED.'}
                    </div>
                  )}

                  {open && (job.position || job.fishery || job.gear || job.seasonStart || job.tripLength || (job.openings ?? 1) > 1) && (
                    <dl className="mb-3 grid grid-cols-2 sm:grid-cols-3 gap-px bg-white/10 brutal-border max-w-4xl">
                      {([
                        ['Position', job.position],
                        ['Fishery', job.fishery],
                        ['Gear', job.gear],
                        ['Starts', job.seasonStart && new Date(`${job.seasonStart}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })],
                        ['Trips', job.tripLength],
                        ['Openings', (job.openings ?? 1) > 1 ? String(job.openings) : ''],
                      ] as [string, string | undefined][]).filter(([, v]) => v).map(([k, v]) => (
                        <div key={k} className="bg-ink px-3 py-2">
                          <dt className="font-mono text-[9px] uppercase tracking-widest text-muted">{k}</dt>
                          <dd className="font-mono text-xs uppercase tracking-wide text-white mt-1">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {open && job.imageUrl && (
                    <div className="mb-3 brutal-border overflow-hidden h-24 md:h-40 max-w-4xl bg-surface">
                      <img src={job.imageUrl} alt={`F/V ${job.boatName}`} className="w-full h-full object-cover" />
                    </div>
                  )}

                  <p className={`text-neutral-400 text-sm mb-1.5 leading-snug font-sans max-w-4xl ${open ? '' : 'line-clamp-2'}`}>
                    {job.description}
                  </p>

                  {open && (
                    <div className="text-[10px] mt-1 mb-1 font-mono uppercase tracking-widest">
                      <CaptainPhone job={job} user={user} />
                    </div>
                  )}
                  <button type="button" onClick={() => toggleRow(job.id)} aria-expanded={open} className="font-mono text-[10px] uppercase tracking-widest text-maritime hover:text-white underline underline-offset-4">
                    {open ? 'Hide details' : 'Details'}
                  </button>
                </div>
                
                <div className="flex flex-row lg:flex-col justify-center lg:w-44 gap-2 lg:pl-5 lg:brutal-border-l [&>button]:flex-1 lg:[&>button]:flex-none">
                  {crewProfile && !job.isSample && (
                    <div className="brutal-border p-4 bg-ink/50 flex flex-col gap-2">
                      {skillMatch[job.id] ? (
                        <>
                          <div className="text-center">
                            <span className="font-display text-4xl text-white">{skillMatch[job.id].length}</span>
                            <span className="block font-mono text-[10px] uppercase tracking-widest text-muted">
                              {skillMatch[job.id].length === 1 ? 'SKILL IN COMMON' : 'SKILLS IN COMMON'}
                            </span>
                          </div>
                          <p className="text-[9px] font-mono text-neutral-400 leading-relaxed text-center uppercase">
                            {skillMatch[job.id].length > 0
                              ? skillMatch[job.id].join(' · ')
                              : 'None of your listed skills appear in this posting. Read it through anyway.'}
                          </p>
                        </>
                      ) : (
                        <button 
                          onClick={() => {
                            playSonarPing();
                            checkSkills(job);
                          }}
                          className="w-full text-maritime font-mono text-[10px] uppercase tracking-widest font-bold hover:text-white transition-colors"
                        >
                          ♦ COMPARE MY SKILLS
                        </button>
                      )}
                    </div>
                  )}
                  {job.isSample ? (
                    <div className="w-full brutal-border px-4 py-2.5 font-mono text-[10px] uppercase tracking-widest text-center text-muted leading-relaxed">
                      EXAMPLE LISTING<br />NOT A REAL POSITION
                    </div>
                  ) : (
                  <>
                  <button 
                    disabled={appliedJobs.has(job.id) || (!!job.status && job.status !== 'open')}
                    onClick={() => {
                      playRadioClick();
                      if (!user) {
                        requestSignIn();
                        return;
                      }
                      setApplyForm(f => ({ ...f, name: f.name || crewProfile?.name || user.displayName || '' }));
                      setApplyingTo(job);
                    }}
                    className="w-full bg-maritime text-ink px-3 py-2 font-mono text-[11px] uppercase tracking-[0.15em] font-bold transition-colors hover:bg-white text-center disabled:bg-surface disabled:text-muted disabled:cursor-default disabled:hover:bg-surface"
                  >
                    {appliedJobs.has(job.id) ? 'APPLIED ✓' : job.status && job.status !== 'open' ? 'NOT TAKING APPLICATIONS' : user ? 'APPLY NOW' : 'LOGIN TO APPLY'}
                  </button>
                  <button 
                    onClick={() => toggleSaveJob(job)}
                    className={`w-full brutal-border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.15em] font-bold transition-colors flex items-center justify-center gap-2 ${savedJobs.has(job.id) ? 'bg-white text-ink' : 'bg-transparent text-white hover:bg-surface'}`}
                  >
                    <Star className={`h-4 w-4 ${savedJobs.has(job.id) ? 'fill-ink' : ''}`} />
                    {savedJobs.has(job.id) ? 'SAVED' : 'SAVE JOB'}
                  </button>
                  </>
                  )}
                </div>
              </motion.div>
            );
          })
        ) : (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-center py-32 brutal-border bg-surface"
          >
            <h3 className="text-4xl font-display uppercase text-white mb-4">{jobsLoaded ? 'NO JOBS FOUND' : 'LOADING JOBS...'}</h3>
            {jobsLoaded && <p className="text-muted font-mono text-xs uppercase tracking-widest">Try adjusting your search or filters.</p>}
          </motion.div>
        )}
      </div>

      {/* Apply Modal */}
      <AnimatePresence>
        {applyingTo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-surface brutal-border p-8 max-w-lg w-full relative"
            >
              <button 
                onClick={() => {
                  setApplyingTo(null);
                  setIsConfirming(false);
                }}
                className="absolute top-4 right-4 text-muted hover:text-white font-mono text-xs uppercase tracking-widest"
              >
                CLOSE [X]
              </button>
              
              {isSuccess ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 brutal-border bg-maritime text-ink flex items-center justify-center mx-auto mb-6 font-display text-3xl">✓</div>
                  <h3 className="text-3xl font-display uppercase text-white mb-2">APPLICATION SENT</h3>
                  <p className="text-muted font-mono text-xs uppercase tracking-widest">Capt. {applyingTo.captainName} will review your profile.</p>
                </div>
              ) : isConfirming ? (
                <div className="text-center py-8">
                  <h3 className="text-3xl font-display uppercase text-maritime mb-4">CONFIRM SUBMISSION</h3>
                  <p className="text-white font-sans text-sm mb-8 leading-relaxed">
                    You are about to submit your application for <strong>{applyingTo.title}</strong> on the <strong>F/V {applyingTo.boatName}</strong>. Are you ready to send this to Capt. {applyingTo.captainName}?
                  </p>
                  
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <button
                      onClick={cancelApply}
                      disabled={isSubmitting}
                      className="px-6 py-3 border border-white/20 text-white font-mono text-xs uppercase tracking-widest hover:bg-white/5 transition-colors disabled:opacity-50"
                    >
                      GO BACK
                    </button>
                    <button
                      onClick={confirmApply}
                      disabled={isSubmitting}
                      className="px-6 py-3 bg-maritime text-ink font-mono text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors disabled:opacity-50"
                    >
                      {isSubmitting ? 'TRANSMITTING...' : 'YES, SEND IT'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h3 className="text-3xl font-display uppercase text-white mb-2">APPLY FOR POSITION</h3>
                  <p className="text-maritime font-mono text-xs uppercase tracking-widest mb-8">
                    {applyingTo.title} • F/V {applyingTo.boatName}
                  </p>
                  
                  <form onSubmit={handleApplySubmit} className="space-y-6">
                    <div className="space-y-2">
                      <label htmlFor="apply-full-name" className="block text-white font-mono text-[10px] uppercase tracking-widest">Full Name</label>
                      <input id="apply-full-name"
                        required
                        type="text"
                        value={applyForm.name}
                        onChange={e => setApplyForm({...applyForm, name: e.target.value})}
                        className="w-full p-3 bg-ink brutal-border text-white font-mono text-xs outline-none focus:border-maritime transition-colors"
                        placeholder="YOUR NAME"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="apply-experience" className="block text-white font-mono text-[10px] uppercase tracking-widest">Experience</label>
                      <select id="apply-experience"
                        required
                        value={applyForm.experience}
                        onChange={e => setApplyForm({...applyForm, experience: e.target.value})}
                        className="w-full p-3 bg-ink brutal-border text-white font-mono text-xs outline-none focus:border-maritime transition-colors appearance-none [&>option]:bg-ink"
                      >
                        <option value="">SELECT EXPERIENCE</option>
                        <option value="greenhorn">GREENHORN (0 YEARS)</option>
                        <option value="1-3">1-3 YEARS</option>
                        <option value="3-5">3-5 YEARS</option>
                        <option value="5+">5+ YEARS</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="apply-message-to-captain" className="block text-white font-mono text-[10px] uppercase tracking-widest">Message to Captain</label>
                      <textarea id="apply-message-to-captain"
                        required
                        value={applyForm.message}
                        onChange={e => setApplyForm({...applyForm, message: e.target.value})}
                        maxLength={2000}
                        className="w-full p-3 bg-ink brutal-border text-white font-sans text-sm outline-none focus:border-maritime transition-colors resize-none h-32"
                        placeholder="Why are you a good fit for this boat?"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-maritime text-ink px-6 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
                    >
                      {isSubmitting ? 'TRANSMITTING...' : 'SUBMIT APPLICATION'}
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
