import { useState,useRef,useEffect } from 'react';
import { useNavigate,useSearchParams } from 'react-router-dom';
import { Upload,X,FileText } from 'lucide-react';
import { harbors } from '../data';
import { useAuth } from '../AuthContext';
import { requestSignIn } from '../lib/session';
import { api } from '../lib/api';
import { playSonarPing } from '../utils/audio';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';
import { downscaleImage } from '../lib/image';

export default function PostCrew() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const { user, role, loading } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  // Editing: what the profile already had, so a photo or resume left alone stays, and one taken away is removed.
  const [hadAvatar, setHadAvatar] = useState(false);
  const [hadResume, setHadResume] = useState(false);
  const [resumeRemoved, setResumeRemoved] = useState(false);
  const [editLoaded, setEditLoaded] = useState(!editId);
  const [formData, setFormData] = useState({
    name: '',
    experience: '',
    location: 'dutch-harbor',
    skills: '',
    certifications: '',
    references: '',
    preferredFishingMethods: '',
    personalGear: '',
    availableDate: '',
    specificRoles: '',
    bio: '',
    avatar: '',
    willingToTravel: false,
  });

  useEffect(() => {
    if (!editId || !user) return;
    let cancelled = false;
    api.get<{ crew: any[] }>('/api/me/crew').then(({ crew }) => {
      if (cancelled) return;
      const p = crew.find(c => c.id === editId);
      if (!p) {
        toast("That profile wasn't found. You can only edit your own.", 'error');
        navigate('/hub?tab=posts');
        return;
      }
      const harbor = harbors.find(h => `${h.name}, ${h.state}` === p.location);
      setFormData({
        name: p.name,
        experience: p.experience ?? '',
        location: harbor?.id ?? 'dutch-harbor',
        skills: (p.skills ?? []).join(', '),
        certifications: (p.certifications ?? []).join(', '),
        references: p.references ?? '',
        preferredFishingMethods: (p.preferredFishingMethods ?? []).join(', '),
        personalGear: p.personalGear ?? '',
        availableDate: (p.availableDate ?? '').slice(0, 10),
        specificRoles: (p.roles ?? []).join(', '),
        bio: p.bio ?? '',
        avatar: '',
        willingToTravel: !!p.willingToTravel,
      });
      if (p.avatar) { setProfilePic(p.avatar); setHadAvatar(true); }
      setHadResume(!!p.hasResume);
      setEditLoaded(true);
    }).catch(err => {
      toast(`Couldn't load that profile. ${friendlyError(err)}`, 'error');
      navigate('/hub?tab=posts');
    });
    return () => { cancelled = true; };
  }, [editId, user?.id]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, blob } = await downscaleImage(file, 512);
      setProfilePic(dataUrl);
      setAvatarBlob(blob);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't use that image.");
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeProfilePic = () => {
    setProfilePic(null);
    setAvatarBlob(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast('That resume is too large. Resumes can be up to 10 MB.', 'error');
        e.target.value = '';
        return;
      }
      setResumeFile(file);
      setResumeRemoved(false);
    }
  };

  const removeResume = () => {
    setResumeFile(null);
    setResumeRemoved(true);
    if (resumeInputRef.current) {
      resumeInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast("You must be logged in to post a profile.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const list = (text: string) => text.split(',').map(x => x.trim()).filter(Boolean);
      // Files go up first; the profile then refers to them. The resume stays private on the server.
      const avatarUploadId = avatarBlob ? (await api.upload('avatar', avatarBlob, 'avatar.jpg')).id : undefined;
      const resumeUploadId = resumeFile ? (await api.upload('resume', resumeFile, resumeFile.name)).id : undefined;
      const harbor = harbors.find(h => h.id === formData.location);

      const body = {
        name: formData.name,
        experience: formData.experience,
        location: harbor ? `${harbor.name}, ${harbor.state}` : formData.location,
        skills: list(formData.skills),
        certifications: list(formData.certifications),
        roles: list(formData.specificRoles),
        personalGear: formData.personalGear,
        availableDate: formData.availableDate,
        references: formData.references,
        preferredFishingMethods: list(formData.preferredFishingMethods),
        bio: formData.bio,
        willingToTravel: formData.willingToTravel,
        avatarUploadId,
        resumeUploadId,
      };
      if (editId) {
        await api.put(`/api/crew/${editId}`, {
          ...body,
          removeAvatar: hadAvatar && !profilePic && !avatarBlob,
          removeResume: hadResume && resumeRemoved && !resumeFile,
        });
      } else {
        await api.post('/api/crew', body);
      }
      
      setIsSubmitting(false);
      setIsSuccess(true);
      playSonarPing();
      setTimeout(() => {
        navigate(editId ? '/hub?tab=posts' : '/crew');
      }, 2000);
    } catch (error) {
       console.error("Error posting profile:", error);
       toast(`Failed to ${editId ? 'save' : 'post'} profile. ${friendlyError(error)}`, 'error');
       setIsSubmitting(false);
    }
  };

  if (loading || (user && !editLoaded)) {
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
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em] mb-12">You must be signed in to post a crew profile.</p>
        <button 
          onClick={requestSignIn}
          className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white inline-block"
        >
          SIGN IN TO DISPATCH
        </button>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
        <div className="w-24 h-24 brutal-border bg-maritime text-ink flex items-center justify-center mx-auto mb-8 font-display text-5xl">✓</div>
        <h1 className="text-6xl md:text-8xl font-display uppercase text-white tracking-tight leading-none mb-6">{editId ? 'PROFILE UPDATED' : 'PROFILE POSTED'}</h1>
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em]">{editId ? 'Your changes are saved. Taking you back to your listings...' : 'Your crew profile is now live. Redirecting to Captains: Find Crew...'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12 py-4 sm:py-5 w-full">
      <div className="mb-3 brutal-border-b pb-3">
        <div className="inline-block bg-maritime text-ink px-3 py-1 font-mono text-[10px] uppercase tracking-widest font-bold mb-4">FOR CREW</div>
        <h1 className="text-3xl sm:text-5xl font-display uppercase text-white tracking-tight leading-none">{editId ? 'EDIT CREW PROFILE' : 'POST CREW PROFILE'}</h1>
        <p className="text-maritime font-mono text-xs uppercase tracking-[0.2em] mt-6">{editId ? 'Keep your availability and certifications current so captains can trust what they read.' : "Let captains know you're looking for work."}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="block text-white font-mono text-xs uppercase tracking-widest">Profile Picture</label>
          <div className="flex items-center gap-6">
            <div className="relative h-16 w-16 shrink-0 bg-ink brutal-border overflow-hidden">
              {profilePic ? (
                <>
                  <img src={profilePic} alt="Profile preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={removeProfilePic}
                    className="absolute top-1 right-1 bg-ink text-white p-1 brutal-border hover:text-red-500 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted">
                  <Upload className="w-6 h-6 opacity-50" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                ref={fileInputRef}
                className="hidden"
                id="profile-upload"
              />
              <label
                htmlFor="profile-upload"
                className="inline-block cursor-pointer bg-surface brutal-border py-2 px-4 text-white font-mono text-xs uppercase tracking-widest hover:text-maritime transition-colors"
              >
                SELECT IMAGE
              </label>
              <p className="mt-2 text-muted font-mono text-[10px] uppercase tracking-widest">
                RECOMMENDED: SQUARE IMAGE, MAX 2MB
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-white font-mono text-xs uppercase tracking-widest">Resume (PDF/Docx)</label>
          <div className="flex items-center gap-6">
            <div className="relative h-16 w-16 shrink-0 bg-ink brutal-border flex items-center justify-center p-2 text-center overflow-hidden">
              {resumeFile || (hadResume && !resumeRemoved) ? (
                <>
                  <FileText className="w-8 h-8 text-maritime" />
                  <button
                    type="button"
                    onClick={removeResume}
                    className="absolute top-1 right-1 bg-ink text-white p-1 brutal-border hover:text-red-500 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-muted">
                  <Upload className="w-6 h-6 opacity-50 mb-1" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleResumeChange}
                ref={resumeInputRef}
                className="hidden"
                id="resume-upload"
              />
              <label
                htmlFor="resume-upload"
                className="inline-block cursor-pointer bg-surface brutal-border py-2 px-4 text-white font-mono text-xs uppercase tracking-widest hover:text-maritime transition-colors"
              >
                SELECT RESUME
              </label>
              {resumeFile ? (
                 <p className="mt-2 text-maritime font-mono text-[10px] uppercase tracking-widest truncate max-w-xs">
                   SELECTED: {resumeFile.name}
                 </p>
              ) : hadResume && !resumeRemoved ? (
                 <p className="mt-2 text-maritime font-mono text-[10px] uppercase tracking-widest">
                   RESUME ON FILE. SELECT ANOTHER TO REPLACE IT, OR REMOVE IT WITH THE X.
                 </p>
              ) : (
                 <p className="mt-2 text-muted font-mono text-[10px] uppercase tracking-widest">
                   OPTIONAL: UPLOAD YOUR RESUME (MAX 1MB)
                 </p>
              )}
            </div>
          </div>
        </div>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label htmlFor="crew-full-name" className="block text-white font-mono text-xs uppercase tracking-widest">Full Name</label>
          <input id="crew-full-name"
            type="text"
            required
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
            placeholder="e.g. JOHN DOE"
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
          />
        </div>

        <div className="contents">
          <div className="space-y-1">
            <label htmlFor="crew-experience-level" className="block text-white font-mono text-xs uppercase tracking-widest">Experience Level</label>
            <select id="crew-experience-level"
              className="w-full p-2.5 bg-surface brutal-border text-white font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors appearance-none cursor-pointer [&>option]:bg-ink"
              value={formData.experience}
              onChange={e => setFormData({...formData, experience: e.target.value})}
            >
              <option value="">SELECT EXPERIENCE</option>
              <option value="GREENHORN">GREENHORN (0 YEARS)</option>
              <option value="1-3 YEARS">1-3 YEARS</option>
              <option value="3-5 YEARS">3-5 YEARS</option>
              <option value="5+ YEARS">5+ YEARS</option>
              <option value="VETERAN">VETERAN (10+ YEARS)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="crew-current-location" className="block text-white font-mono text-xs uppercase tracking-widest">Current Location</label>
            <select id="crew-current-location"
              className="w-full p-2.5 bg-surface brutal-border text-white font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors appearance-none cursor-pointer [&>option]:bg-ink"
              value={formData.location}
              onChange={e => setFormData({...formData, location: e.target.value})}
            >
              {harbors.map(h => (
                <option key={h.id} value={h.id}>{h.name}, {h.state}</option>
              ))}
            </select>
          </div>
        </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label htmlFor="crew-specific-roles" className="block text-white font-mono text-xs uppercase tracking-widest">Roles (comma separated)</label>
          <input id="crew-specific-roles"
            type="text"
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
            placeholder="e.g. DECKHAND, COOK, SKIFFMAN"
            value={formData.specificRoles}
            onChange={e => setFormData({...formData, specificRoles: e.target.value})}
          />
        </div>

        <div className="contents">
          <div className="space-y-1">
            <label htmlFor="crew-available-date" className="block text-white font-mono text-xs uppercase tracking-widest">Available Date</label>
            <input id="crew-available-date"
              type="date"
              className="w-full p-2.5 bg-surface brutal-border text-white font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors appearance-none cursor-pointer"
              value={formData.availableDate}
              onChange={e => setFormData({...formData, availableDate: e.target.value})}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="crew-personal-gear-owned" className="block text-white font-mono text-xs uppercase tracking-widest">Personal Gear Owned</label>
            <input id="crew-personal-gear-owned"
              type="text"
              className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
              placeholder="e.g. RAIN GEAR, BOOTS, KNIFE"
              value={formData.personalGear}
              onChange={e => setFormData({...formData, personalGear: e.target.value})}
            />
          </div>
        </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#0EA5E9]"
            checked={formData.willingToTravel}
            onChange={e => setFormData({...formData, willingToTravel: e.target.checked})}
          />
          <span className="text-white font-mono text-xs uppercase tracking-widest">Willing to travel for work</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label htmlFor="crew-skills" className="block text-white font-mono text-xs uppercase tracking-widest">Skills</label>
          <input id="crew-skills"
            type="text"
            required
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
            placeholder="e.g. DECKHAND, COOK, ENGINEER, NET MENDING"
            value={formData.skills}
            onChange={e => setFormData({...formData, skills: e.target.value})}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="crew-certifications" className="block text-white font-mono text-xs uppercase tracking-widest">Certifications</label>
          <input id="crew-certifications"
            type="text"
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
            placeholder="e.g. CPR, FIRST AID, STCW, MASTER 100 TON"
            value={formData.certifications}
            onChange={e => setFormData({...formData, certifications: e.target.value})}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="crew-preferred-fishing-methods" className="block text-white font-mono text-xs uppercase tracking-widest">Fishing methods</label>
          <input id="crew-preferred-fishing-methods"
            type="text"
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
            placeholder="e.g. LONGLINE, POTS/TRAPS, GILLNET, SEINE"
            value={formData.preferredFishingMethods}
            onChange={e => setFormData({...formData, preferredFishingMethods: e.target.value})}
          />
        </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label htmlFor="crew-references" className="block text-white font-mono text-xs uppercase tracking-widest">References (Names & Contact Info)</label>
          <textarea id="crew-references"
            rows={4}
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-sans text-sm outline-none focus:border-maritime transition-colors resize-none"
            placeholder="e.g. Capt. John Smith (F/V Ocean Star) - 555-0102"
            value={formData.references}
            onChange={e => setFormData({...formData, references: e.target.value})}
          ></textarea>
        </div>

        <div className="space-y-1">
          <label htmlFor="crew-bio-about-me" className="block text-white font-mono text-xs uppercase tracking-widest">Bio / About Me</label>
          <textarea id="crew-bio-about-me"
            required
            rows={4}
            className="w-full p-2.5 bg-surface brutal-border text-white placeholder-muted font-sans text-sm outline-none focus:border-maritime transition-colors resize-none"
            placeholder="Tell captains about your background, work ethic, and what kind of boat you're looking for..."
            value={formData.bio}
            onChange={e => setFormData({...formData, bio: e.target.value})}
          ></textarea>
        </div>
        </div>

        <button 
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-maritime text-ink px-8 py-3 font-mono text-sm uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
        >
          {isSubmitting ? (editId ? 'SAVING...' : 'TRANSMITTING...') : (editId ? 'SAVE CHANGES' : 'PUBLISH CREW PROFILE')}
        </button>
      </form>
    </div>
  );
}
