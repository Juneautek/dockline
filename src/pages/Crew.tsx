import { RatingLink } from '../components/Reviews';
import { useState,useEffect } from 'react';
import { motion,AnimatePresence } from 'framer-motion';
import { Link,useSearchParams } from 'react-router-dom';
import { harbors,CrewProfile,crewProfiles,withSamples } from '../data';
import { useAuth } from '../AuthContext';
import { requestSignIn } from '../lib/session';
import { api } from '../lib/api';
import { usePolling } from '../lib/hooks';
import { ShieldCheck,Award } from 'lucide-react';
import { playRadioClick,playSonarPing } from '../utils/audio';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';
import ResumeLink from '../components/ResumeLink';
import CrewAlerts from '../components/CrewAlerts';
import { POSITIONS } from '../lib/jobOptions';

function getCertBadgeStyle(cert: string) {
  const lower = cert.toLowerCase();
  if (lower.includes('uscg') || lower.includes('master') || lower.includes('100-ton') || lower.includes('ton')) {
    return 'border-amber-400/60 bg-amber-400/10 text-amber-300';
  }
  if (lower.includes('stcw') || lower.includes('safety')) {
    return 'border-emerald-400/60 bg-emerald-400/10 text-emerald-300';
  }
  if (lower.includes('drill') || lower.includes('conductor')) {
    return 'border-orange-400/60 bg-orange-400/10 text-orange-300';
  }
  if (lower.includes('aid') || lower.includes('cpr') || lower.includes('medic')) {
    return 'border-rose-400/60 bg-rose-400/10 text-rose-300';
  }
  return 'border-maritime/60 bg-maritime/10 text-maritime';
}

export default function Crew() {
  const [searchParams] = useSearchParams();
  const harborParam = searchParams.get('harbor');
  const { user, canPostJobs } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedHarbor, setSelectedHarbor] = useState<string>('all');
  const [willingToTravelOnly, setWillingToTravelOnly] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedCertifications, setSelectedCertifications] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const [viewingProfile, setViewingProfile] = useState<CrewProfile | null>(null);
  const [recruitingCrew, setRecruitingCrew] = useState<CrewProfile | null>(null);
  const [recruitForm, setRecruitForm] = useState({ boatName: '', position: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // A captain's shortlist: which profiles are saved, kept in step with the server.
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!user || !canPostJobs) { setSavedIds(new Set()); return; }
    api.get<{ saved: { id: string }[] }>('/api/saved-crew').then(d => setSavedIds(new Set(d.saved.map(x => x.id)))).catch(() => {});
  }, [user?.id, canPostJobs]);

  const toggleSaved = async (crew: CrewProfile) => {
    const was = savedIds.has(crew.id);
    try {
      if (was) await api.del(`/api/saved-crew/${crew.id}`);
      else await api.put(`/api/saved-crew/${crew.id}`, {});
      setSavedIds(prev => { const next = new Set(prev); if (was) next.delete(crew.id); else next.add(crew.id); return next; });
      toast(was ? `${crew.name} removed from your saved crew.` : `${crew.name} saved. Find them under Saved in your Hub.`);
    } catch (err) {
      toast(`Couldn't update your saved crew. ${friendlyError(err)}`, 'error');
    }
  };
  const canSave = (crew: CrewProfile) => !!user && canPostJobs && !crew.isSample && crew.authorId !== user.id;

  // Crew profiles: loaded now and refreshed every minute. Built-in examples only appear while there are few real profiles.
  const crewFeed = usePolling(() => api.get<{ crew: CrewProfile[] }>('/api/crew'), 60_000);
  const crewLoaded = !crewFeed.loading || crewFeed.data !== null || crewFeed.error !== null;
  const fbCrew: CrewProfile[] = crewFeed.data ? withSamples(crewFeed.data.crew, crewProfiles) : crewFeed.error ? crewProfiles : [];

  useEffect(() => {
    if (harborParam) {
      setSelectedHarbor(harborParam);
    }
  }, [harborParam]);

  useEffect(() => {
    const crewId = searchParams.get('id');
    if (crewId && fbCrew.length > 0) {
      const found = fbCrew.find(c => c.id === crewId);
      if (found) setViewingProfile(found);
    }
  }, [searchParams, fbCrew]);

  const handleRecruitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !recruitingCrew) return;
    setIsSubmitting(true);
    
    try {
      await api.post('/api/messages', {
        type: 'recruit_offer',
        crewId: recruitingCrew.id,
        boatName: recruitForm.boatName,
        position: recruitForm.position,
        message: recruitForm.message,
      });
      
      setIsSubmitting(false);
      setIsSuccess(true);
      playSonarPing();
      setTimeout(() => {
        setIsSuccess(false);
        setRecruitingCrew(null);
        setRecruitForm({ boatName: '', position: '', message: '' });
      }, 2000);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
      toast(`Failed to send the offer. ${friendlyError(err)}`, 'error');
    }
  };

  const filteredCrew = fbCrew.filter(crew => {
    const matchesSearch = crew.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (crew.skills && crew.skills.some(s => s.toLowerCase().includes(searchTerm.toLowerCase())));
    const harborObj = harbors.find(h => h.id === selectedHarbor);
    const matchesHarbor = selectedHarbor === 'all' || (
      harborObj 
        ? (crew.location?.toLowerCase().includes(harborObj.name.toLowerCase()) || 
           crew.location?.toLowerCase().includes(harborObj.state.toLowerCase()))
        : crew.location?.toLowerCase().includes(selectedHarbor.toLowerCase().replace(/-/g, ' '))
    );
    const matchesRole = roleFilter === 'all' || (crew.roles ?? []).some((r) => r.toLowerCase() === roleFilter.toLowerCase());
    const matchesTravel = !willingToTravelOnly || crew.willingToTravel;
    const matchesCertifications = selectedCertifications.length === 0 || 
                                  selectedCertifications.every(c => crew.certifications?.includes(c));

    return matchesSearch && matchesHarbor && matchesRole && matchesTravel && matchesCertifications;
  });

  const availableCertifications = Array.from(
    new Set(
      fbCrew.flatMap(c => c.certifications || [])
    )
  ).sort();

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 py-8 w-full">
      <div className="flex flex-row justify-between items-end mb-3 gap-3 brutal-border-b pb-3">
        <div>
          <h1 className="text-4xl md:text-5xl font-display uppercase text-white tracking-tight leading-none">FIND CREW</h1>
          <p className="hidden sm:block text-maritime font-mono text-xs uppercase tracking-[0.2em] mt-2">Discover deckhands and specialists for your vessel.</p>
        </div>
        <div className="flex gap-4">
          {user ? (
            <Link to="/post-crew" className="bg-maritime text-ink px-4 sm:px-8 py-2.5 sm:py-4 font-mono text-[10px] sm:text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white text-center">
              CREW:<br/>POST PROFILE
            </Link>
          ) : (
            <button onClick={requestSignIn} className="bg-maritime text-ink px-4 sm:px-8 py-2.5 sm:py-4 font-mono text-[10px] sm:text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white text-center">
              CREW:<br/>LOGIN TO POST
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col brutal-border mb-3 bg-surface">
        <div className="flex flex-col md:flex-row">
          <div className="flex-1 brutal-border-b md:brutal-border-b-0 md:brutal-border-r">
            <input
              type="text"
              placeholder="SEARCH BY NAME OR SKILL..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full p-3 bg-transparent text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:bg-ink transition-colors"
            />
          </div>
          <div className="md:w-96 border-b border-white/20 md:border-b-0 md:brutal-border-r">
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
          <button 
            className="md:w-auto p-4 flex items-center justify-center gap-2 bg-transparent text-white font-mono text-xs uppercase tracking-widest hover:bg-ink transition-colors"
            onClick={() => setShowFilters(!showFilters)}
          >
            {showFilters ? 'HIDE FILTERS' : 'MORE FILTERS'}
          </button>
        </div>
        
        <AnimatePresence>
          {showFilters && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="brutal-border-t overflow-hidden"
            >
              <div className="p-6 md:p-8 flex flex-col md:flex-row gap-8 bg-ink/50">
                
                {/* Certifications Filter */}
                {availableCertifications.length > 0 && (
                  <div className="flex-1">
                    <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-4">CERTIFICATIONS</h3>
                    <div className="flex flex-wrap gap-2">
                      {availableCertifications.map(cert => (
                        <button
                          key={cert}
                          onClick={() => {
                            playRadioClick();
                            if (selectedCertifications.includes(cert)) {
                              setSelectedCertifications(selectedCertifications.filter(c => c !== cert));
                            } else {
                              setSelectedCertifications([...selectedCertifications, cert]);
                            }
                          }}
                          className={`font-mono text-[10px] uppercase px-3 py-2 tracking-widest transition-colors brutal-border ${
                            selectedCertifications.includes(cert) 
                              ? 'bg-maritime text-ink font-bold' 
                              : 'bg-surface text-white hover:bg-white hover:text-ink'
                          }`}
                        >
                          {cert}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Willing to Travel Filter */}
                <div className="md:w-64">
                  <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-4">TRAVEL PREFERENCES</h3>
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className={`w-5 h-5 brutal-border flex items-center justify-center transition-colors ${
                      willingToTravelOnly ? 'bg-maritime text-ink' : 'bg-surface group-hover:border-maritime'
                    }`}>
                      {willingToTravelOnly && (
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                      )}
                    </div>
                    <span className="font-mono text-xs uppercase text-white group-hover:text-maritime transition-colors tracking-widest">
                      WILLING TO TRAVEL ONLY
                    </span>
                    <input 
                      type="checkbox" 
                      className="hidden"
                      checked={willingToTravelOnly}
                      onChange={(e) => {
                        playRadioClick();
                        setWillingToTravelOnly(e.target.checked);
                      }}
                    />
                  </label>
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Role filter, and a captain's saved searches (crew alerts) */}
      <div className="flex flex-wrap items-start gap-x-6 gap-y-2 mb-3">
        <select aria-label="Role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-surface brutal-border text-white font-mono text-[10px] uppercase tracking-widest px-3 py-2 outline-none cursor-pointer [&>option]:bg-ink">
          <option value="all">ANY ROLE</option>
          {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        {user && canPostJobs && (
          <CrewAlerts signedIn filters={{ keyword: searchTerm, harborId: selectedHarbor === 'all' ? '' : selectedHarbor, role: roleFilter === 'all' ? '' : roleFilter, travel: willingToTravelOnly }}
            onApply={(f) => { setSearchTerm(f.keyword); setSelectedHarbor(f.harborId); setRoleFilter(f.role); setWillingToTravelOnly(f.travel); }} />
        )}
      </div>

      {/* Quick Certification Filter Chips */}
      {availableCertifications.length > 0 && (
        <div className="flex items-center gap-2 mb-3 overflow-x-auto pb-1 scrollbar-none">
          <span className="font-mono text-[10px] uppercase text-muted tracking-widest shrink-0 flex items-center gap-1">
            <Award className="h-3.5 w-3.5 text-maritime" /> LICENSES:
          </span>
          {availableCertifications.map(cert => {
            const isSelected = selectedCertifications.includes(cert);
            return (
              <button
                key={cert}
                onClick={() => {
                  playRadioClick();
                  if (isSelected) {
                    setSelectedCertifications(selectedCertifications.filter(c => c !== cert));
                  } else {
                    setSelectedCertifications([...selectedCertifications, cert]);
                  }
                }}
                className={`font-mono text-[9px] uppercase tracking-widest px-2.5 py-1 border transition-colors shrink-0 ${
                  isSelected 
                    ? 'border-maritime bg-maritime text-ink font-bold' 
                    : 'border-white/20 bg-surface text-neutral-300 hover:border-white'
                }`}
              >
                {cert}
              </button>
            );
          })}
          {selectedCertifications.length > 0 && (
            <button
              onClick={() => {
                playRadioClick();
                setSelectedCertifications([]);
              }}
              className="font-mono text-[9px] uppercase tracking-widest text-muted hover:text-white underline ml-2 shrink-0"
            >
              CLEAR
            </button>
          )}
        </div>
      )}

      {/* Crew Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-px bg-line brutal-border">
        {filteredCrew.length > 0 ? (
          filteredCrew.map((crew, index) => {
            return (
              <motion.div
                key={crew.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="bg-ink p-3.5 hover:bg-surface transition-colors flex flex-col group"
              >
                <div className="flex items-start gap-3 mb-2">
                  <div className="h-11 w-11 shrink-0 brutal-border bg-surface flex items-center justify-center text-white font-display text-xl overflow-hidden">
                    {crew.avatar ? <img src={crew.avatar} alt={crew.name} className="w-full h-full object-cover" /> : crew.name?.charAt(0) || '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-2xl font-display uppercase text-white leading-none group-hover:text-maritime transition-colors truncate">{crew.name}</h2>
                      <div className="shrink-0 text-right">
                        {crew.isSample ? (
                          <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest font-bold">EXAMPLE</span>
                        ) : (
                          <div className="font-mono text-[10px] uppercase tracking-widest font-bold">
                            <RatingLink rating={crew.rating} count={crew.reviews} userId={crew.authorId} name={crew.name} />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="font-mono text-[10px] text-muted uppercase tracking-widest mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{crew.experience} EXP • {crew.location}</span>
                      {(crew.hasResume || crew.resumeUrl) && <span className="bg-white text-ink px-1.5 py-0.5 text-[8px] font-bold">RESUME</span>}
                      {crew.willingToTravel && <span className="text-emerald-300">TRAVELS</span>}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 mb-2">
                  {(crew.roles && crew.roles.length > 0 ? crew.roles : ['DECKHAND']).map(role => (
                    <span key={role} className="bg-maritime text-ink px-2 py-0.5 font-mono text-[8px] uppercase tracking-widest font-bold">{role}</span>
                  ))}
                </div>

                {crew.certifications && crew.certifications.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {crew.certifications.map(cert => (
                      <span key={cert} className={`border px-2 py-0.5 font-mono text-[8px] uppercase tracking-widest font-bold flex items-center gap-1 ${getCertBadgeStyle(cert)}`}>
                        <ShieldCheck className="h-2.5 w-2.5 shrink-0" /> {cert}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-1 mb-3 flex-1">
                  {crew.skills.slice(0, 5).map(skill => (
                    <span key={skill} className="brutal-border text-white font-mono text-[10px] uppercase px-1.5 py-0.5 tracking-widest">
                      {skill}
                    </span>
                  ))}
                  {crew.skills.length > 5 && <span className="font-mono text-[10px] uppercase tracking-widest text-muted self-center">+{crew.skills.length - 5} more</span>}
                </div>

                <div className="flex gap-2 mt-auto pt-3 brutal-border-t">
                  {crew.isSample ? (
                    <div className="flex-1 brutal-border py-2.5 font-mono text-[9px] uppercase tracking-widest text-center text-muted leading-relaxed">
                      EXAMPLE PROFILE
                    </div>
                  ) : user && !canPostJobs ? (
                    <div className="flex-1 brutal-border py-2.5 font-mono text-[9px] uppercase tracking-widest text-center text-muted leading-relaxed" title="Only approved captains can send recruitment offers">
                      CAPTAINS ONLY
                    </div>
                  ) : (
                  <button 
                    onClick={() => {
                      playRadioClick();
                      user ? setRecruitingCrew(crew) : requestSignIn();
                    }}
                    className="flex-1 bg-maritime text-ink py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white text-center block"
                  >
                    {user ? 'RECRUIT' : 'LOGIN TO RECRUIT'}
                  </button>
                  )}
                  <button 
                    onClick={() => {
                      playRadioClick();
                      setViewingProfile(crew);
                    }}
                    className="flex-1 brutal-border bg-transparent text-white py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] font-bold transition-colors hover:bg-surface text-center"
                  >
                    PROFILE
                  </button>
                  {canSave(crew) && (
                    <button
                      onClick={() => { playRadioClick(); toggleSaved(crew); }}
                      aria-pressed={savedIds.has(crew.id)}
                      title={savedIds.has(crew.id) ? 'Remove from your saved crew' : 'Save to your shortlist'}
                      className={`brutal-border px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] font-bold transition-colors ${savedIds.has(crew.id) ? 'bg-white text-ink' : 'bg-transparent text-white hover:bg-surface'}`}
                    >
                      {savedIds.has(crew.id) ? '★ SAVED' : '☆ SAVE'}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="col-span-full text-center py-32 bg-surface">
            <h3 className="text-4xl font-display uppercase text-white mb-4">{crewLoaded ? 'NO CREW FOUND' : 'LOADING CREW...'}</h3>
            {crewLoaded && <p className="text-muted font-mono text-xs uppercase tracking-widest">Try adjusting your search or filters.</p>}
          </div>
        )}
      </div>

      {/* Profile Modal */}
      <AnimatePresence>
        {viewingProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-surface brutal-border p-8 max-w-2xl w-full relative"
            >
              <button 
                onClick={() => setViewingProfile(null)}
                className="absolute top-4 right-4 text-muted hover:text-white font-mono text-xs uppercase tracking-widest"
              >
                CLOSE [X]
              </button>
              
              <div className="flex flex-col md:flex-row gap-8 mb-8">
                <div className="h-32 w-32 brutal-border bg-ink flex-shrink-0 flex items-center justify-center text-white font-display text-6xl overflow-hidden">
                  {viewingProfile.avatar ? <img src={viewingProfile.avatar} alt={viewingProfile.name} className="w-full h-full object-cover" /> : viewingProfile.name?.charAt(0) || '?'}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <h2 className="text-4xl font-display uppercase text-white">{viewingProfile.name}</h2>
                    <div className="text-right font-mono text-xs uppercase tracking-widest font-bold">
                      <RatingLink rating={viewingProfile.rating} count={viewingProfile.reviews} userId={viewingProfile.authorId} name={viewingProfile.name} example={viewingProfile.isSample} />
                    </div>
                  </div>
                  <div className="font-mono text-xs text-muted uppercase tracking-widest mb-4">
                    {viewingProfile.experience} EXP • {viewingProfile.location}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {viewingProfile.skills.map(skill => (
                      <span key={skill} className="brutal-border text-white font-mono text-[10px] uppercase px-2 py-1 tracking-widest">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-6 brutal-border-t pt-6">
                <div>
                  <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-2">ABOUT</h3>
                  <p className="text-neutral-300 font-sans text-sm leading-relaxed whitespace-pre-wrap">
                    {viewingProfile.bio}
                  </p>
                </div>
                
                <ResumeLink crew={viewingProfile} user={user} canView={canPostJobs} />

                {viewingProfile.certifications && viewingProfile.certifications.length > 0 && (
                  <div>
                    <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-2">LICENSES & CERTIFICATIONS <span className="text-muted normal-case">(self-reported)</span></h3>
                    <div className="flex flex-wrap gap-2">
                      {viewingProfile.certifications.map(cert => (
                        <span key={cert} className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest font-bold flex items-center gap-1.5 ${getCertBadgeStyle(cert)}`}>
                          <ShieldCheck className="h-3 w-3 shrink-0" /> {cert}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {(() => {
                  const methods = Array.isArray(viewingProfile.preferredFishingMethods)
                    ? viewingProfile.preferredFishingMethods
                    : typeof viewingProfile.preferredFishingMethods === 'string'
                    ? (viewingProfile.preferredFishingMethods as string).split(',').map(s => s.trim()).filter(Boolean)
                    : [];
                  if (methods.length === 0) return null;
                  return (
                    <div>
                      <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-2">PREFERRED FISHING METHODS</h3>
                      <div className="flex flex-wrap gap-2">
                        {methods.map(method => (
                          <span key={method} className="bg-surface brutal-border text-white font-mono text-[10px] uppercase px-2 py-1 tracking-widest">
                            {method}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {viewingProfile.references && (
                  <div>
                    <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-2">REFERENCES</h3>
                    <p className="text-neutral-300 font-sans text-sm leading-relaxed whitespace-pre-wrap">
                      {viewingProfile.references}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">WILLING TO TRAVEL</h3>
                    <p className="text-white font-mono text-xs uppercase">{viewingProfile.willingToTravel ? 'YES' : 'NO'}</p>
                  </div>
                  <div>
                    <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">AVAILABLE FROM</h3>
                    <p className="text-white font-mono text-xs uppercase">
                      {viewingProfile.availableDate
                        ? new Date(`${viewingProfile.availableDate.slice(0, 10)}T12:00:00`).toLocaleDateString()
                        : viewingProfile.availableFrom ? new Date(viewingProfile.availableFrom).toLocaleDateString() : 'NOT STATED'}
                    </p>
                  </div>
                </div>

                {viewingProfile.personalGear && (
                  <div>
                    <h3 className="text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">PERSONAL GEAR</h3>
                    <p className="text-white font-mono text-xs uppercase">{viewingProfile.personalGear}</p>
                  </div>
                )}
              </div>

              <div className="mt-8 flex gap-4">
                <button 
                  onClick={() => {
                    if (!user) {
                      requestSignIn();
                      return;
                    }
                    setViewingProfile(null);
                    setRecruitingCrew(viewingProfile);
                  }}
                  className="flex-1 bg-maritime text-ink py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white text-center block"
                >
                  {user ? 'RECRUIT CREW' : 'LOGIN TO RECRUIT'}
                </button>
                <button 
                  onClick={() => {
                    if (!user) {
                      requestSignIn();
                      return;
                    }
                    setViewingProfile(null);
                    setRecruitingCrew(viewingProfile);
                  }}
                  className="flex-1 brutal-border bg-transparent text-white py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-surface text-center block"
                >
                  DIRECT MESSAGE
                </button>
                {canSave(viewingProfile) && (
                  <button
                    onClick={() => toggleSaved(viewingProfile)}
                    aria-pressed={savedIds.has(viewingProfile.id)}
                    className={`brutal-border px-6 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors ${savedIds.has(viewingProfile.id) ? 'bg-white text-ink' : 'bg-transparent text-white hover:bg-surface'}`}
                  >
                    {savedIds.has(viewingProfile.id) ? '★ SAVED' : '☆ SAVE'}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Recruit Modal */}
      <AnimatePresence>
        {recruitingCrew && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-surface brutal-border p-8 max-w-lg w-full relative"
            >
              <button 
                onClick={() => setRecruitingCrew(null)}
                className="absolute top-4 right-4 text-muted hover:text-white font-mono text-xs uppercase tracking-widest"
              >
                CLOSE [X]
              </button>
              
              {isSuccess ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 brutal-border bg-maritime text-ink flex items-center justify-center mx-auto mb-6 font-display text-3xl">✓</div>
                  <h3 className="text-3xl font-display uppercase text-white mb-2">OFFER SENT</h3>
                  <p className="text-muted font-mono text-xs uppercase tracking-widest">{recruitingCrew.name} will review your offer.</p>
                </div>
              ) : (
                <>
                  <h3 className="text-3xl font-display uppercase text-white mb-2">RECRUIT CREW</h3>
                  <p className="text-maritime font-mono text-xs uppercase tracking-widest mb-8">
                    OFFER POSITION TO {recruitingCrew.name}
                  </p>
                  
                  <form onSubmit={handleRecruitSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <label htmlFor="recruit-your-boat-name" className="block text-white font-mono text-[10px] uppercase tracking-widest">Your Boat Name</label>
                      <input id="recruit-your-boat-name"
                        required
                        type="text"
                        value={recruitForm.boatName}
                        onChange={e => setRecruitForm({...recruitForm, boatName: e.target.value})}
                        className="w-full p-3 bg-ink brutal-border text-white font-mono text-xs outline-none focus:border-maritime transition-colors"
                        placeholder="F/V NORTHERN STAR"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="recruit-position-offered" className="block text-white font-mono text-[10px] uppercase tracking-widest">Position Offered</label>
                      <input id="recruit-position-offered"
                        required
                        type="text"
                        value={recruitForm.position}
                        onChange={e => setRecruitForm({...recruitForm, position: e.target.value})}
                        className="w-full p-3 bg-ink brutal-border text-white font-mono text-xs outline-none focus:border-maritime transition-colors"
                        placeholder="e.g. DECKHAND, ENGINEER"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="recruit-message-offer-details" className="block text-white font-mono text-[10px] uppercase tracking-widest">Message / Offer Details</label>
                      <textarea id="recruit-message-offer-details"
                        required
                        value={recruitForm.message}
                        onChange={e => setRecruitForm({...recruitForm, message: e.target.value})}
                        className="w-full p-3 bg-ink brutal-border text-white font-sans text-sm outline-none focus:border-maritime transition-colors resize-none h-32"
                        placeholder="Provide details about the trip, pay share, and dates..."
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-maritime text-ink px-6 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
                    >
                      {isSubmitting ? 'TRANSMITTING...' : 'SEND OFFER'}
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
