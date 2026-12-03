import React,{ useState,useEffect } from 'react';
import { downscaleImage } from '../lib/image';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';
import { motion } from 'framer-motion';
import { Save,Upload,X,Shield,Loader2 } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { requestSignIn } from '../lib/session';
import { api } from '../lib/api';
import { playSonarPing } from '../utils/audio';
import ChangeEmailCard from '../components/ChangeEmailCard';
import { Collapsible } from '../components/dashboard';
import AccountDataCard from '../components/AccountDataCard';

export default function EditCaptainProfile() {
  const { user, role, captainStatus, refresh } = useAuth();
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    boatName: '',
    experience: '',
    certifications: '',
    email: '',
    password: '',
    currentPassword: '',
    avatar: '',
    phone: '',
    hidePhone: false,
    notifyEmail: true,
    notifyReminders: true,
    userRole: 'crew',
    bio: ''
  });

  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [avatarFile, setAvatarFile] = useState<Blob | null>(null);

  useEffect(() => {
    async function loadProfile() {
      if (!user) return;
      try {
        const { profile } = await api.get<{ profile: any }>('/api/me/profile');
        setFormData({
          name: profile.name || '',
          boatName: profile.boatName || '',
          experience: profile.experience || '',
          certifications: profile.certifications || '',
          email: profile.email || '',
          password: '',
          currentPassword: '',
          avatar: profile.avatarUrl || '',
          phone: profile.phone || '',
          hidePhone: !!profile.hidePhone,
          notifyEmail: profile.notifyEmail !== false,
          notifyReminders: profile.notifyReminders !== false,
          userRole: profile.role || role || 'crew',
          bio: profile.bio || ''
        });
      } catch (err) {
        console.error("Failed to load profile:", err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [user]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, blob } = await downscaleImage(file, 512);
      setAvatarFile(blob);
      setFormData((f) => ({ ...f, avatar: dataUrl }));
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't use that image.");
      e.target.value = '';
    }
  };

  const removeImage = () => {
    setAvatarFile(null);
    setFormData({ ...formData, avatar: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    setErrorMsg('');
    try {
      if (formData.password) {
        await api.post('/api/auth/password', { currentPassword: formData.currentPassword, newPassword: formData.password });
      }
      const avatarUploadId = avatarFile ? (await api.upload('avatar', avatarFile, 'avatar.jpg')).id : undefined;
      const { profile } = await api.put<{ profile: any }>('/api/me/profile', {
        name: formData.name,
        boatName: formData.boatName,
        experience: formData.experience,
        certifications: formData.certifications,
        phone: formData.phone,
        hidePhone: formData.hidePhone,
        notifyEmail: formData.notifyEmail,
        notifyReminders: formData.notifyReminders,
        bio: formData.bio,
        avatarUploadId,
        removeAvatar: !formData.avatar && !avatarFile,
      });
      await refresh();
      setSaved(true);
      playSonarPing();
      setTimeout(() => setSaved(false), 3000);
      setFormData(prev => ({...prev, password: '', currentPassword: '', avatar: profile.avatarUrl || ''}));
      setAvatarFile(null);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Failed to update profile. ${friendlyError(err)}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-maritime" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
        <h1 className="text-4xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-6">LOGIN REQUIRED</h1>
        <p className="text-muted font-mono text-xs uppercase tracking-[0.2em] mb-12">You must be signed in to edit your profile.</p>
        <button 
          onClick={requestSignIn}
          className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white inline-block"
        >
          SIGN IN
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12 py-5 w-full">
      <div className="mb-4 brutal-border-b pb-3">
        <h1 className="text-4xl md:text-5xl font-display uppercase text-white tracking-tight leading-none mb-2">EDIT PROFILE</h1>
        <p className="text-maritime font-mono text-xs uppercase tracking-[0.2em] flex items-center gap-2">
          <Shield className="h-4 w-4" /> User Profile Settings
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-12">
        {errorMsg && (
          <div className="p-4 bg-red-900/50 brutal-border border-red-500 text-white font-mono text-xs uppercase">
            ERROR: {errorMsg}
          </div>
        )}
        <div className="brutal-border p-4 sm:p-6 bg-surface space-y-5">
          <div className="flex flex-col md:flex-row gap-5 items-start">
            <div className="flex-shrink-0">
              <div className="h-40 w-40 brutal-border bg-ink overflow-hidden relative group">
                {formData.avatar ? (
                  <>
                    <img src={formData.avatar} alt="Profile" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white brutal-border opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted font-display text-4xl uppercase">
                    {formData.name.charAt(0) || '?'}
                  </div>
                )}
                
                <label className="absolute bottom-0 left-0 w-full bg-black/70 text-white text-[10px] font-mono uppercase tracking-widest py-2 text-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  <Upload className="h-3 w-3 inline-block mr-1" /> Change
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </label>
              </div>
            </div>

            <div className="flex-1 space-y-6 w-full">
              <div className="space-y-2">
                <label className="block text-white font-mono text-xs uppercase tracking-widest">Account type</label>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3 py-2 brutal-border bg-surface font-mono text-[10px] uppercase tracking-widest text-white">
                    {role === 'admin' ? 'ADMIN' : role === 'captain' ? 'VESSEL CAPTAIN' : role === 'vendor' ? 'VENDOR' : 'CREW / DECKHAND'}
                  </span>
                  {role === 'captain' && captainStatus === 'pending' && (
                    <span className="font-mono text-[10px] uppercase tracking-widest text-amber-300">Awaiting approval</span>
                  )}
                  {role !== 'captain' && role !== 'admin' && (
                    <a href="/register-captain" className="font-mono text-[10px] uppercase tracking-widest text-maritime underline underline-offset-2 hover:text-white">
                      Apply as a captain
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label htmlFor="profile-full-name" className="block text-white font-mono text-xs uppercase tracking-widest">Full Name</label>
                  <input id="profile-full-name"
                    type="text"
                    required
                    className="w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                
                {(formData.userRole === 'captain' || role === 'captain') && (
                  <div className="space-y-2">
                    <label htmlFor="profile-boat-name" className="block text-white font-mono text-xs uppercase tracking-widest">Boat Name (Captains)</label>
                    <input id="profile-boat-name"
                      type="text"
                      className="w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
                      value={formData.boatName}
                      onChange={e => setFormData({...formData, boatName: e.target.value})}
                    />
                  </div>
                )}

                <div className="space-y-2 md:col-span-2">
                  <label htmlFor="profile-personal-bio-fleet-experienc" className="block text-white font-mono text-xs uppercase tracking-widest">Personal Bio / Fleet Experience</label>
                  <textarea id="profile-personal-bio-fleet-experienc"
                    rows={3}
                    className="w-full p-4 bg-ink brutal-border text-white placeholder-muted font-sans text-xs outline-none focus:border-maritime transition-colors resize-none"
                    placeholder="Briefly describe your fishing background, vessel operations, target fisheries, or gear skills..."
                    value={formData.bio}
                    onChange={e => setFormData({...formData, bio: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-experience" className="block text-white font-mono text-xs uppercase tracking-widest">Experience</label>
                  <input id="profile-experience"
                    type="text"
                    className="w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
                    value={formData.experience}
                    onChange={e => setFormData({...formData, experience: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-certifications" className="block text-white font-mono text-xs uppercase tracking-widest">Certifications</label>
                  <input id="profile-certifications"
                    type="text"
                    className="w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
                    value={formData.certifications}
                    onChange={e => setFormData({...formData, certifications: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="profile-email-address" className="block text-white font-mono text-xs uppercase tracking-widest">Email Address</label>
                  <input id="profile-email-address"
                    type="email"
                    disabled
                    className="w-full p-4 bg-ink/50 brutal-border text-muted font-mono text-xs uppercase tracking-widest outline-none cursor-not-allowed"
                    value={formData.email}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-phone-number" className="block text-white font-mono text-xs uppercase tracking-widest">Phone Number</label>
                  <input id="profile-phone-number"
                    type="tel"
                    className="w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
                    placeholder="(555) 555-5555"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-change-password" className="block text-white font-mono text-xs uppercase tracking-widest">Change Password</label>
                  <input id="profile-change-password"
                    type="password"
                    placeholder="New password (leave blank to keep)"
                    autoComplete="new-password"
                    maxLength={128}
                    className="w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                  />
                  {formData.password && (
                    <input
                      type="password"
                      required
                      placeholder="Current password"
                      autoComplete="current-password"
                      maxLength={128}
                      className="w-full p-4 bg-ink brutal-border text-white placeholder-muted font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
                      value={formData.currentPassword}
                      onChange={e => setFormData({...formData, currentPassword: e.target.value})}
                    />
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4">
                <input
                  type="checkbox"
                  id="hidePhone"
                  checked={formData.hidePhone}
                  onChange={(e) => setFormData({...formData, hidePhone: e.target.checked})}
                  className="w-4 h-4 rounded-none bg-ink border-white text-maritime focus:ring-0 cursor-pointer"
                />
                <label htmlFor="hidePhone" className="text-xs font-mono text-white uppercase tracking-widest cursor-pointer hover:text-maritime transition-colors">
                  HIDE PHONE NUMBER UNLESS USER HAS ACCESS
                </label>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="notifyEmail"
                  checked={formData.notifyEmail}
                  onChange={(e) => setFormData({...formData, notifyEmail: e.target.checked})}
                  className="w-4 h-4 rounded-none bg-ink border-white text-maritime focus:ring-0 cursor-pointer"
                />
                <label htmlFor="notifyEmail" className="text-xs font-mono text-white uppercase tracking-widest cursor-pointer hover:text-maritime transition-colors">
                  EMAIL ME ABOUT APPLICATIONS, REPLIES AND DECISIONS
                </label>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="notifyReminders"
                  checked={formData.notifyReminders}
                  onChange={(e) => setFormData({...formData, notifyReminders: e.target.checked})}
                  className="w-4 h-4 rounded-none bg-ink border-white text-maritime focus:ring-0 cursor-pointer"
                />
                <label htmlFor="notifyReminders" className="text-xs font-mono text-white uppercase tracking-widest cursor-pointer hover:text-maritime transition-colors">
                  EMAIL ME LICENCE EXPIRY AND SEASON REMINDERS
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end items-center gap-4">
          {saved && (
            <motion.span 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-maritime font-mono text-xs uppercase tracking-widest"
            >
              Changes Saved!
            </motion.span>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-3 bg-maritime text-ink px-12 py-6 font-mono text-sm uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>

      <div className="mt-4 space-y-3">
        <Collapsible id="profile-email" title="Change email address" defaultOpen={false}><ChangeEmailCard /></Collapsible>
        <Collapsible id="profile-data" title="Your data: download or delete" defaultOpen={false}><AccountDataCard /></Collapsible>
      </div>
    </div>
  );
}
