import { useState,useRef,useEffect } from 'react';
import type { FormEvent,ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Upload,X,CheckCircle } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { api } from '../lib/api';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';
import { downscaleImage } from '../lib/image';

export default function RegisterCaptain() {
  const { user, captainStatus, signUp, refresh } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    boatName: '',
    experience: '',
    certifications: '',
    email: '',
    password: '',
    phone: '',
    hidePhone: false
  });

  useEffect(() => {
    async function loadExistingProfile() {
      if (!user) return;
      try {
        const { profile } = await api.get<{ profile: any }>('/api/me/profile');
        setFormData(prev => ({
          ...prev,
          name: profile.name || '',
          email: profile.email || '',
          boatName: profile.boatName || '',
          experience: profile.experience || '',
          certifications: profile.certifications || '',
          phone: profile.phone || '',
          hidePhone: !!profile.hidePhone,
        }));
        if (profile.avatarUrl) setProfilePic(profile.avatarUrl);
      } catch (err) {
        console.error("Failed to load user profile in RegisterCaptain:", err);
      }
    }
    loadExistingProfile();
  }, [user]);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // New here? Make the account first (the server signs you in), then apply.
      if (!user) await signUp(formData.name.trim(), formData.email.trim(), formData.password);
      const avatarUploadId = avatarBlob ? (await api.upload('avatar', avatarBlob, 'avatar.jpg')).id : undefined;
      await api.post('/api/me/captain-application', {
        name: formData.name,
        boatName: formData.boatName,
        experience: formData.experience,
        certifications: formData.certifications,
        phone: formData.phone,
        hidePhone: formData.hidePhone,
        avatarUploadId,
      });
      await refresh();
      setIsSubmitted(true);
    } catch (error: any) {
      console.error("Error registering captain:", error);
      toast(`Registration failed. ${friendlyError(error)}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (isSubmitted) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 min-h-[80vh]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="brutal-border bg-surface p-12 max-w-2xl w-full text-center"
        >
          <div className="w-24 h-24 brutal-border bg-ink flex items-center justify-center mx-auto mb-8">
            <span className="text-maritime font-display text-5xl">OK</span>
          </div>
          <h2 className="text-6xl font-display text-white mb-6 uppercase">
            {captainStatus === 'pending' ? 'APPLICATION RECEIVED' : 'WELCOME ABOARD'}
          </h2>
          <p className="text-muted font-mono text-xs uppercase tracking-widest mb-12 leading-relaxed">
            {captainStatus === 'pending'
              ? 'Your captain profile is awaiting approval from the Dockline team. You can browse the crew database now and post jobs as soon as you are approved.'
              : 'Your captain profile has been updated. You are authorized to post jobs and access the crew database.'}
          </p>
          <Link 
            to="/crew"
            className="inline-block bg-maritime text-ink px-12 py-5 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white"
          >
            PROCEED TO CREW DIRECTORY
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col lg:flex-row w-full min-h-[calc(100vh-58px)]">
      
      {/* Left Side - Info */}
      <div className="w-full lg:w-1/2 bg-maritime p-5 sm:p-12 lg:p-24 flex flex-col justify-center relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-5xl sm:text-7xl lg:text-[8vw] font-display text-ink mb-3 sm:mb-8 leading-[0.9] uppercase tracking-tight">
            JOIN THE<br/>FLEET
          </h1>
          <p className="text-ink/80 font-mono text-sm uppercase tracking-widest max-w-md leading-relaxed mb-4 sm:mb-12 font-bold">
            Register as a captain to browse crew profiles and post jobs for your vessel.
          </p>
          
          <div className="space-y-3 sm:space-y-8">
            <div className="brutal-border border-ink/20 p-3 sm:p-6 bg-ink/5">
              <h3 className="text-ink font-display text-2xl sm:text-3xl uppercase mb-1 sm:mb-2">CREW PROFILES</h3>
              <p className="text-ink/70 font-mono text-[10px] uppercase tracking-widest font-bold">Browse crew profiles with their skills, certifications and resumes.</p>
            </div>
            <div className="brutal-border border-ink/20 p-3 sm:p-6 bg-ink/5">
              <h3 className="text-ink font-display text-2xl sm:text-3xl uppercase mb-1 sm:mb-2">FILL YOUR BOAT FAST</h3>
              <p className="text-ink/70 font-mono text-[10px] uppercase tracking-widest font-bold">Post jobs instantly and reach deckhands in your specific harbor.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 p-5 sm:p-12 lg:p-24 bg-ink flex flex-col justify-center">
        <div className="max-w-xl w-full mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-5xl font-display text-white uppercase">REGISTRATION</h2>
            {user && (
              <span className="px-3 py-1 bg-maritime/20 text-maritime border border-maritime/40 font-mono text-[9px] uppercase tracking-widest font-bold">
                ACCOUNT UPGRADE
              </span>
            )}
          </div>

          {!user && (
            <p className="mb-8 font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed">
              Creating your account and your captain profile together.{' '}
              Already have an account?{' '}
              <Link to="/login?next=/register-captain" className="text-maritime underline underline-offset-2 hover:text-white">Sign in first</Link>.
            </p>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-8">
            <div className="space-y-4">
              <label className="text-[10px] font-mono text-muted uppercase tracking-widest block">Profile / Boat Picture</label>
              <div className="flex items-center gap-6">
                <div className="relative h-24 w-24 shrink-0 bg-surface brutal-border overflow-hidden">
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
                    id="captain-profile-upload"
                  />
                  <label
                    htmlFor="captain-profile-upload"
                    className="inline-block cursor-pointer bg-transparent brutal-border border-white py-3 px-6 text-white font-mono text-[10px] uppercase tracking-widest hover:bg-white hover:text-ink transition-colors"
                  >
                    SELECT IMAGE
                  </label>
                  <p className="mt-2 text-muted font-mono text-[10px] uppercase tracking-widest">
                    MAX 2MB. SQUARE RECOMMENDED.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
              <div className="space-y-3">
                <label htmlFor="reg-full-name" className="text-[10px] font-mono text-muted uppercase tracking-widest">Full Name</label>
                <input id="reg-full-name"
                  required
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="CAPT. JOHN DOE"
                  className="w-full bg-transparent brutal-border-b py-3 text-white placeholder-neutral-700 font-mono text-sm uppercase focus:border-maritime outline-none transition-colors"
                />
              </div>

              <div className="space-y-3">
                <label htmlFor="reg-vessel-name" className="text-[10px] font-mono text-muted uppercase tracking-widest">Vessel Name</label>
                <input id="reg-vessel-name"
                  required
                  type="text"
                  name="boatName"
                  value={formData.boatName}
                  onChange={handleChange}
                  placeholder="F/V SEA ROVER"
                  className="w-full bg-transparent brutal-border-b py-3 text-white placeholder-neutral-700 font-mono text-sm uppercase focus:border-maritime outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
              <div className="space-y-3">
                <label htmlFor="reg-experience" className="text-[10px] font-mono text-muted uppercase tracking-widest">Experience</label>
                <select id="reg-experience"
                  required
                  name="experience"
                  value={formData.experience}
                  onChange={handleChange}
                  className="w-full bg-transparent brutal-border-b py-3 text-white font-mono text-sm uppercase focus:border-maritime outline-none transition-colors appearance-none cursor-pointer [&>option]:bg-ink"
                >
                  <option value="" disabled>SELECT YEARS...</option>
                  <option value="0-5">0-5 YEARS</option>
                  <option value="5-10">5-10 YEARS</option>
                  <option value="10-20">10-20 YEARS</option>
                  <option value="20+">20+ YEARS</option>
                </select>
              </div>

              <div className="space-y-3">
                <label htmlFor="reg-certifications" className="text-[10px] font-mono text-muted uppercase tracking-widest">Certifications</label>
                <input id="reg-certifications"
                  type="text"
                  name="certifications"
                  value={formData.certifications}
                  onChange={handleChange}
                  placeholder="USCG 100T, CPR..."
                  className="w-full bg-transparent brutal-border-b py-3 text-white placeholder-neutral-700 font-mono text-sm uppercase focus:border-maritime outline-none transition-colors"
                />
              </div>
            </div>

            <div className="pt-8 space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] font-mono text-muted uppercase tracking-widest">
                  Email Address {user && <span className="text-maritime">(VERIFIED ACCOUNT)</span>}
                </label>
                <input
                  required
                  type="email"
                  name="email"
                  disabled={!!user}
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="CAPTAIN@EXAMPLE.COM"
                  className={`w-full bg-transparent brutal-border-b py-3 text-white placeholder-neutral-700 font-mono text-sm uppercase focus:border-maritime outline-none transition-colors ${user ? 'opacity-70 cursor-not-allowed text-neutral-400' : ''}`}
                />
              </div>

              <div className="space-y-3">
                <label htmlFor="reg-direct-contact-phone" className="text-[10px] font-mono text-muted uppercase tracking-widest">Direct Contact Phone</label>
                <input id="reg-direct-contact-phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="(555) 555-5555"
                  className="w-full bg-transparent brutal-border-b py-3 text-white placeholder-neutral-700 font-mono text-sm uppercase focus:border-maritime outline-none transition-colors"
                />
              </div>

              {user ? (
                <div className="p-4 bg-surface brutal-border flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-maritime shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono text-white uppercase tracking-widest font-bold">AUTHENTICATED USER ACTIVE</p>
                    <p className="text-[9px] font-mono text-muted uppercase tracking-widest mt-0.5">
                      Signed in as {user.email}. No new password is needed to apply as a captain.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <label htmlFor="reg-password" className="text-[10px] font-mono text-muted uppercase tracking-widest">Password</label>
                  <input id="reg-password"
                    required
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full bg-transparent brutal-border-b py-3 text-white placeholder-neutral-700 font-mono text-sm uppercase focus:border-maritime outline-none transition-colors"
                  />
                </div>
              )}
            </div>

            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                name="hidePhone"
                id="hidePhone"
                checked={formData.hidePhone}
                onChange={(e) => setFormData({...formData, hidePhone: e.target.checked})}
                className="mt-0.5 w-4 h-4 rounded-none bg-surface border-white text-maritime focus:ring-0 cursor-pointer"
              />
              <label htmlFor="hidePhone" className="text-[10px] font-mono text-muted uppercase tracking-widest cursor-pointer hover:text-white transition-colors leading-relaxed">
                HIDE DIRECT PHONE NUMBER FROM PUBLIC / SCRAPERS
                <span className="block text-[9px] text-neutral-500 normal-case mt-0.5">
                  Direct phone will be hidden by default. Crew will submit applications through secure in-app messaging.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-white text-ink px-8 py-5 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-maritime mt-8 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'PROCESSING...' : user ? 'UPGRADE ACCOUNT TO CAPTAIN' : 'INITIALIZE CAPTAIN PROFILE'}
            </button>
            
            <p className="text-[10px] text-muted font-mono uppercase tracking-widest mt-6">
              BY REGISTERING, YOU AGREE TO OUR <Link to="/terms" className="text-white hover:text-maritime transition-colors">TERMS OF USE</Link> AND <Link to="/privacy" className="text-white hover:text-maritime transition-colors">PRIVACY PAGE</Link>.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
