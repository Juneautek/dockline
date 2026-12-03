import { useState,useRef,useEffect } from 'react';
import { useNavigate,Link,useSearchParams } from 'react-router-dom';
import { Upload,X,Shield } from 'lucide-react';
import { harbors } from '../data';
import { useAuth } from '../AuthContext';
import { requestSignIn } from '../lib/session';
import { api } from '../lib/api';
import { playSonarPing } from '../utils/audio';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';
import { downscaleImage } from '../lib/image';
import { FISHERIES, GEARS, POSITIONS, TRIP_LENGTHS } from '../lib/jobOptions';

const fieldCls = 'w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors [&>option]:bg-ink';

export default function PostJob() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const [existingImage, setExistingImage] = useState<string>('');
  const { user, role, loading, captainStatus, canPostJobs } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [boatImageDataUrl, setBoatImageDataUrl] = useState<string>(''); // preview
  const [boatImageBlob, setBoatImageBlob] = useState<Blob | null>(null);
  
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, blob } = await downscaleImage(file, 800, 0.7);
      setBoatImageDataUrl(dataUrl);
      setBoatImageBlob(blob);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't use that image.");
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = () => {
    setExistingImage('');
    setBoatImageDataUrl('');
    setBoatImageBlob(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const [formData, setFormData] = useState({
    title: '',
    boatName: '',
    harborId: 'dutch-harbor-ak',
    pay: '',
    description: '',
    position: '',
    fishery: '',
    gear: '',
    seasonStart: '',
    tripLength: '',
    openings: '1',
  });

  const [captainPhone, setCaptainPhone] = useState('');
  const [hideCaptainPhone, setHideCaptainPhone] = useState(false);

  useEffect(() => {
    async function loadCaptainData() {
      if (!user || editId) return; // editing an existing job: its own details are loaded below instead
      try {
        const { profile } = await api.get<{ profile: { phone: string; hidePhone: boolean; boatName: string } }>('/api/me/profile');
        if (profile.phone) setCaptainPhone(profile.phone);
        setHideCaptainPhone(profile.hidePhone);
        if (profile.boatName) setFormData(prev => ({ ...prev, boatName: profile.boatName }));
      } catch (err) {
        console.error("Error loading captain profile in PostJob:", err);
      }
    }
    loadCaptainData();
  }, [user, editId]);

  // Editing: load the job and its phone number (the owner is always allowed to see it).
  useEffect(() => {
    if (!editId || !user) return;
    let cancelled = false;
    (async () => {
      try {
        const { job } = await api.get<{ job: any }>(`/api/jobs/${editId}`);
        if (job.authorId !== user.id && role !== 'admin') {
          toast("You can only edit your own jobs.", 'error');
          navigate('/hub?tab=posts', { replace: true });
          return;
        }
        const contact = await api.get<{ phone: string | null }>(`/api/jobs/${editId}/contact`).catch(() => ({ phone: null }));
        if (cancelled) return;
        setFormData({
          title: job.title, boatName: job.boatName, harborId: job.harborId, pay: job.pay, description: job.description,
          position: job.position, fishery: job.fishery, gear: job.gear, seasonStart: job.seasonStart, tripLength: job.tripLength,
          openings: String(job.openings ?? 1),
        });
        setCaptainPhone(contact.phone ?? '');
        setHideCaptainPhone(!!job.hideCaptainPhone);
        setExistingImage(job.imageUrl ?? '');
      } catch (err) {
        toast(`Couldn't load that job. ${friendlyError(err)}`, 'error');
        navigate('/hub?tab=posts', { replace: true });
      }
    })();
    return () => { cancelled = true; };
  }, [editId, user, role, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast("You must be logged in to post a job.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // The photo goes up as a file first; the job then refers to it.
      const imageUploadId = boatImageBlob ? (await api.upload('image', boatImageBlob, 'boat.jpg')).id : undefined;
      const body = {
        ...formData,
        openings: Number(formData.openings) || 1,
        phone: captainPhone.trim() || undefined,
        hideCaptainPhone,
        imageUploadId,
      };
      if (editId) await api.put(`/api/jobs/${editId}`, { ...body, removeImage: !imageUploadId && !existingImage });
      else await api.post('/api/jobs', body);

      setIsSubmitting(false);
      setIsSuccess(true);
      playSonarPing();
      setTimeout(() => {
        navigate(editId ? '/hub?tab=posts' : '/jobs');
      }, 2000);
    } catch (error) {
       console.error("Error posting job:", error);
       toast(`Failed to ${editId ? 'save' : 'post'} job. ${friendlyError(error)}`, 'error');
       setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em] mb-12">LOADING...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
        <h1 className="text-4xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-6">LOGIN REQUIRED</h1>
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em] mb-12">You must be signed in to post a job.</p>
        <button 
          onClick={requestSignIn}
          className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white inline-block"
        >
          SIGN IN TO DISPATCH
        </button>
      </div>
    );
  }

  if (role === 'captain' && captainStatus === 'pending') {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
        <h1 className="text-4xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-6">AWAITING APPROVAL</h1>
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em] mb-8 leading-relaxed max-w-xl mx-auto">
          Your captain registration is being reviewed. You will be able to post jobs as soon as an admin approves it.
        </p>
        <Link
          to="/crew"
          className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white inline-block"
        >
          BROWSE CREW DIRECTORY
        </Link>
      </div>
    );
  }

  if (!canPostJobs) {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
        <h1 className="text-4xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-6">CAPTAINS ONLY</h1>
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em] mb-8 leading-relaxed max-w-xl mx-auto">
          Only registered vessel captains can dispatch berths. Register or upgrade your account to access the captain dispatch network.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link 
            to="/register-captain"
            className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white inline-block"
          >
            REGISTER AS CAPTAIN
          </Link>
          <Link 
            to="/crew"
            className="brutal-border bg-transparent text-white px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-surface inline-block"
          >
            BROWSE CREW DIRECTORY
          </Link>
        </div>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
        <div className="w-24 h-24 brutal-border bg-maritime text-ink flex items-center justify-center mx-auto mb-8 font-display text-5xl">✓</div>
        <h1 className="text-6xl md:text-8xl font-display uppercase text-white tracking-tight leading-none mb-6">{editId ? 'JOB UPDATED' : 'JOB POSTED'}</h1>
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em]">{editId ? 'Your changes are saved. Taking you back to your posts...' : 'Your job posting is now live. Redirecting to Crew: Find A Boat...'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12 py-4 sm:py-5 w-full">
      <div className="mb-3 brutal-border-b pb-3">
        <div className="inline-block bg-maritime text-ink px-3 py-1 font-mono text-[10px] uppercase tracking-widest font-bold mb-2">FOR CAPTAINS</div>
        <h1 className="text-3xl sm:text-5xl font-display uppercase text-white tracking-tight leading-none">{editId ? 'EDIT JOB' : 'POST A JOB'}</h1>
        <p className="text-maritime font-mono text-xs uppercase tracking-[0.2em] mt-2">{editId ? 'Update the details. People who already applied keep their applications.' : 'Find the right crew for your vessel.'}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
        <div className="space-y-1">
          <label htmlFor="job-job-title" className="block text-white font-mono text-xs uppercase tracking-widest">Job Title</label>
          <input id="job-job-title"
            type="text"
            required
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
            placeholder="e.g. EXPERIENCED DECKHAND NEEDED"
            value={formData.title}
            onChange={e => setFormData({...formData, title: e.target.value})}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-white font-mono text-xs uppercase tracking-widest">Boat Photo (Optional)</label>
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-24 shrink-0 bg-ink brutal-border overflow-hidden flex items-center justify-center">
 {(boatImageDataUrl || existingImage) ? (
                <>
                  <img src={boatImageDataUrl || existingImage} alt="Boat preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-1 right-1 bg-ink text-white p-1 brutal-border hover:text-red-500 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <Upload className="w-6 h-6 opacity-50 text-muted" />
              )}
            </div>
            <div className="flex-1">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                ref={fileInputRef}
                className="hidden"
                id="boat-image-upload"
              />
              <label
                htmlFor="boat-image-upload"
                className="inline-block cursor-pointer bg-surface brutal-border py-2 px-4 text-white font-mono text-xs uppercase tracking-widest hover:text-maritime transition-colors"
              >
                SELECT IMAGE
              </label>
              <p className="hidden sm:block mt-1.5 text-muted font-mono text-[10px] uppercase tracking-widest">
                RECOMMENDED: LANDSCAPE IMAGE, SHOWING THE FULL VESSEL
              </p>
            </div>
          </div>
        </div>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="job-boat-name" className="block text-white font-mono text-xs uppercase tracking-widest">Boat Name</label>
            <input id="job-boat-name"
              type="text"
              required
              className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
              placeholder="e.g. NORTHERN STAR"
              value={formData.boatName}
              onChange={e => setFormData({...formData, boatName: e.target.value})}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="job-pay-share" className="block text-white font-mono text-xs uppercase tracking-widest">Pay / Share</label>
            <input id="job-pay-share"
              type="text"
              required
              className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
              placeholder="e.g. 10% CREW SHARE"
              value={formData.pay}
              onChange={e => setFormData({...formData, pay: e.target.value})}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="job-position" className="block text-white font-mono text-xs uppercase tracking-widest">Position</label>
            <select id="job-position" className={fieldCls} value={formData.position} onChange={e => setFormData({...formData, position: e.target.value})}>
              <option value="">NOT SPECIFIED</option>
              {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="job-openings" className="block text-white font-mono text-xs uppercase tracking-widest">Openings</label>
            <input id="job-openings" type="number" min={1} max={50} className={fieldCls} value={formData.openings} onChange={e => setFormData({...formData, openings: e.target.value})} />
          </div>
          <div className="space-y-1">
            <label htmlFor="job-fishery" className="block text-white font-mono text-xs uppercase tracking-widest">Fishery</label>
            <input id="job-fishery" list="fishery-options" maxLength={80} className={fieldCls} placeholder="e.g. SALMON" value={formData.fishery} onChange={e => setFormData({...formData, fishery: e.target.value})} />
            <datalist id="fishery-options">{FISHERIES.map(f => <option key={f} value={f} />)}</datalist>
          </div>
          <div className="space-y-1">
            <label htmlFor="job-gear" className="block text-white font-mono text-xs uppercase tracking-widest">Gear</label>
            <select id="job-gear" className={fieldCls} value={formData.gear} onChange={e => setFormData({...formData, gear: e.target.value})}>
              <option value="">NOT SPECIFIED</option>
              {GEARS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="job-start" className="block text-white font-mono text-xs uppercase tracking-widest">Start date</label>
            <input id="job-start" type="date" className={fieldCls} value={formData.seasonStart} onChange={e => setFormData({...formData, seasonStart: e.target.value})} />
          </div>
          <div className="space-y-1">
            <label htmlFor="job-trip" className="block text-white font-mono text-xs uppercase tracking-widest">Trip length</label>
            <select id="job-trip" className={fieldCls} value={formData.tripLength} onChange={e => setFormData({...formData, tripLength: e.target.value})}>
              <option value="">NOT SPECIFIED</option>
              {TRIP_LENGTHS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="job-harbor-location" className="block text-white font-mono text-xs uppercase tracking-widest">Harbor Location</label>
          <select id="job-harbor-location"
            className="w-full p-2.5 bg-surface brutal-border text-white font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors appearance-none cursor-pointer [&>option]:bg-ink"
            value={formData.harborId}
            onChange={e => setFormData({...formData, harborId: e.target.value})}
          >
            {harbors.map(h => (
              <option key={h.id} value={h.id}>{h.name}, {h.state}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="job-job-description" className="block text-white font-mono text-xs uppercase tracking-widest">Job Description</label>
          <textarea id="job-job-description"
            required
            rows={4}
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-sans text-sm outline-none focus:border-maritime transition-colors resize-none"
            placeholder="Describe the responsibilities, requirements, and what to expect..."
            value={formData.description}
            onChange={e => setFormData({...formData, description: e.target.value})}
          ></textarea>
        </div>

        <div className="p-3 bg-ink/70 brutal-border space-y-2">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-maritime" />
            <h3 className="text-white font-mono text-xs uppercase tracking-widest font-bold">CAPTAIN CONTACT & PRIVACY CONTROLS</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          <div className="space-y-1">
            <label htmlFor="job-direct-phone-number" className="block text-white font-mono text-xs uppercase tracking-widest">Direct Phone Number (Optional)</label>
            <input id="job-direct-phone-number"
              type="tel"
              className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
              placeholder="(555) 555-5555"
              value={captainPhone}
              onChange={e => setCaptainPhone(e.target.value)}
            />
          </div>

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="hideCaptainPhone"
              checked={hideCaptainPhone}
              onChange={e => setHideCaptainPhone(e.target.checked)}
              className="mt-1 w-4 h-4 rounded-none bg-surface border-white text-maritime focus:ring-0 cursor-pointer"
            />
            <label htmlFor="hideCaptainPhone" className="text-xs font-mono text-white uppercase tracking-widest cursor-pointer hover:text-maritime transition-colors leading-relaxed">
              HIDE DIRECT PHONE NUMBER FROM CREW & PUBLIC
              <span className="block text-[10px] text-muted normal-case mt-0.5">
                Applicants must use Dockline confidential in-app messaging to reach you. Your direct number will never be exposed to scrapers or crew.
              </span>
            </label>
          </div>
          </div>
        </div>

        <button 
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-maritime text-ink px-8 py-3 font-mono text-sm uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
        >
          {isSubmitting ? 'SAVING...' : editId ? 'SAVE CHANGES' : 'PUBLISH JOB POSTING'}
        </button>
      </form>
    </div>
  );
}
