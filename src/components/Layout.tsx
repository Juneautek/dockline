import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu,X,LogOut,Volume2,VolumeX } from 'lucide-react';
import { useState,useEffect } from 'react';
import { motion,AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import { useAuth } from '../AuthContext';
import EmailBanner from './EmailBanner';
import { api } from '../lib/api';
import { SIGN_IN_EVENT } from '../lib/session';
import BathymetryBackground from './BathymetryBackground';
import Toaster from './Toaster';
import { isSoundEnabled,toggleSound } from '../utils/audio';

const DEFAULT_TITLE = 'Dockline | Commercial Fishing Maritime Network & Harbors';
const PAGE_TITLES: Record<string, string> = {
  '/login': 'Sign In',
  '/map': 'Docks Map',
  '/jobs': 'Find a Boat',
  '/crew': 'Find Crew',
  '/the-loop': 'The Loop',
  '/loop': 'The Loop',
  '/regulations': 'Regulations & Seasons',
  '/locker': 'The Locker',
  '/hub': 'User Hub',
  '/messages': 'User Hub',
  '/post-job': 'Post a Job',
  '/post-crew': 'Post a Crew Profile',
  '/register-captain': 'Register as Captain',
  '/edit-profile': 'Edit Profile',
  '/terms': 'Terms of Use',
  '/privacy': 'Privacy',
  '/contact': 'Contact',
  '/verify-email': 'Confirm Email',
  '/forgot-password': 'Forgot Password',
  '/confirm-email-change': 'Change Email',
  '/reset-password': 'New Password',
};

export default function Layout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const location = useLocation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const loginHref = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // One title per page, so browser tabs and history entries are distinguishable.
  useEffect(() => {
    const path = location.pathname.replace(/\/+$/, '') || '/';
    const page = PAGE_TITLES[path];
    document.title = path === '/'
      ? DEFAULT_TITLE
      : `${page ?? 'Page not found'} | Dockline`;
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Any page can ask for sign-in; send them to the login page and bring them back afterwards.
  useEffect(() => {
    const go = () => navigate(loginHref);
    window.addEventListener(SIGN_IN_EVENT, go);
    return () => window.removeEventListener(SIGN_IN_EVENT, go);
  }, [navigate, loginHref]);

  // Unread messages: checked now, every 30 seconds, and when the tab regains focus.
  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    let cancelled = false;
    const check = () => api.get<{ unread: number }>('/api/me/summary')
      .then((d) => { if (!cancelled) setUnreadCount(d.unread); })
      .catch(() => {});
    check();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') check(); }, 30_000);
    window.addEventListener('focus', check);
    window.addEventListener('dockline:messages-changed', check);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', check);
      window.removeEventListener('dockline:messages-changed', check);
    };
  }, [user]);

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Docks Map', path: '/map' },
    { name: 'Crew: Find A Boat', path: '/jobs' },
    { name: 'Captains: Find Crew', path: '/crew' },
    { name: 'The Loop', path: '/the-loop' },
    { name: 'Regulations', path: '/regulations' },
    { name: 'The Locker', path: '/locker' }
  ];

  return (
    <div className="min-h-screen text-white flex flex-col font-sans selection:bg-maritime selection:text-ink relative bg-[#020813]">
      {/* Stylish Blue Bathymetric Lines Background Throughout the App */}
      <BathymetryBackground />

      <header data-print="hide"
        className={cn(
          "fixed top-0 w-full z-50 transition-all duration-200 brutal-border-b bg-ink/90 backdrop-blur-md",
          scrolled ? "py-1" : "py-2"
        )}
      >
        <div className="max-w-[1600px] mx-auto px-6 lg:px-12">
          <div className="flex justify-between items-center h-10">
            <div className="flex items-center">
              <Link to="/" className="flex items-center group">
                <img src="/logo.png" alt="Dockline Logo" className="h-8 object-contain" />
              </Link>
            </div>
            
            {/* Desktop Nav */}
            <nav className="hidden xl:flex items-center space-x-8">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={cn(
                      "relative font-mono text-[11px] uppercase tracking-[0.15em] transition-colors py-2",
                      isActive ? "text-maritime" : "text-muted hover:text-white"
                    )}
                  >
                    {item.name}
                    {isActive && (
                      <motion.div
                        layoutId="nav-indicator"
                        className="absolute bottom-0 left-0 right-0 h-px bg-maritime"
                        transition={{ type: "tween", duration: 0.2 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden xl:flex items-center gap-4">
              <button
                onClick={() => setSoundOn(toggleSound())}
                title={soundOn ? 'Tactical Sound FX: ON (Click to mute)' : 'Tactical Sound FX: OFF (Click to unmute)'}
                className="flex items-center gap-1.5 px-2.5 py-1.5 border border-line hover:border-maritime font-mono text-[10px] uppercase tracking-widest text-neutral-400 hover:text-white transition-colors"
              >
                {soundOn ? <Volume2 className="h-3.5 w-3.5 text-maritime animate-pulse" /> : <VolumeX className="h-3.5 w-3.5 text-muted" />}
                <span className="hidden xl:inline">{soundOn ? 'AUDIO ON' : 'AUDIO OFF'}</span>
              </button>

              {user ? (
                <div className="flex items-center gap-4">
                  <span className="hidden 2xl:inline font-mono text-[11px] uppercase tracking-[0.15em] text-white">
                    {user.displayName}
                  </span>
                  <Link 
                    to={unreadCount > 0 ? "/hub?tab=notifications" : "/hub"}
                    className="relative flex items-center font-mono text-[11px] uppercase tracking-[0.15em] text-maritime hover:text-white transition-colors"
                  >
                    User Hub
                    {unreadCount > 0 && (
                      <span className="ml-2 px-1.5 py-0.5 rounded-full bg-red-500 text-white font-mono text-[9px] font-bold animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                  <button 
                    onClick={signOut}
                    className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.15em] text-muted hover:text-white transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </button>
                </div>
              ) : (
                <>
                  <Link
                    to={loginHref}
                    className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted hover:text-white transition-colors"
                  >
                    Log in
                  </Link>
                  <Link 
                    to="/login?mode=signup" 
                    className="bg-maritime text-ink font-mono text-[11px] uppercase tracking-[0.15em] font-bold px-6 py-3 hover:bg-white transition-colors"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>

            {/* Mobile menu button */}
            <div className="flex items-center xl:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-white p-2 relative w-10 h-10 flex items-center justify-center"
              >
                <AnimatePresence mode="wait">
                  {isMobileMenuOpen ? (
                    <motion.div
                      key="close"
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="absolute"
                    >
                      <X className="h-6 w-6" />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="menu"
                      initial={{ rotate: 90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="absolute"
                    >
                      <Menu className="h-6 w-6" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="xl:hidden bg-ink brutal-border-b overflow-y-auto max-h-[calc(100vh-5rem)]"
            >
              <div className="px-6 pt-6 pb-10 flex flex-col gap-6 items-center">
                {navItems.map((item, i) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + i * 0.05 }}
                      className="w-full"
                    >
                      <Link
                        to={item.path}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          "font-display text-3xl uppercase tracking-wide transition-colors text-center w-full block",
                          isActive ? "text-maritime" : "text-muted hover:text-white"
                        )}
                      >
                        {item.name}
                      </Link>
                    </motion.div>
                  );
                })}
                
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + navItems.length * 0.05 }}
                  className="w-full mt-6 pt-6 brutal-border-t border-muted/30 flex flex-col items-center gap-6"
                >
                  {user ? (
                    <>
                      <div className="text-center font-mono text-[11px] uppercase tracking-[0.15em] text-white">
                        {user.displayName}
                      </div>
                      <Link 
                        to={unreadCount > 0 ? "/hub?tab=notifications" : "/hub"}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="relative flex items-center justify-center font-display text-2xl uppercase tracking-wide text-maritime hover:text-white transition-colors"
                      >
                        User Hub
                        {unreadCount > 0 && (
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-red-500 text-white font-mono text-xs font-bold animate-pulse">
                            {unreadCount}
                          </span>
                        )}
                      </Link>
                      <button 
                        onClick={() => {
                          signOut();
                          setIsMobileMenuOpen(false);
                        }}
                        className="flex items-center justify-center gap-2 font-display text-2xl uppercase tracking-wide text-muted hover:text-white transition-colors"
                      >
                        <LogOut className="h-5 w-5" />
                        Log out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to={loginHref}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="w-full text-center font-display text-2xl uppercase tracking-wide text-muted hover:text-white transition-colors block"
                      >
                        Log in
                      </Link>
                      <Link 
                        to="/login?mode=signup" 
                        onClick={() => setIsMobileMenuOpen(false)} 
                        className="w-full bg-maritime text-ink font-display text-2xl uppercase tracking-wide px-6 py-4 text-center mt-2 hover:bg-white transition-colors"
                      >
                        Sign up
                      </Link>
                    </>
                  )}

                  <button
                    onClick={() => setSoundOn(toggleSound())}
                    className="w-full flex items-center justify-center gap-2 border border-line p-3 font-mono text-xs uppercase tracking-widest text-neutral-300 hover:text-white hover:border-maritime transition-colors"
                  >
                    {soundOn ? <Volume2 className="h-4 w-4 text-maritime animate-pulse" /> : <VolumeX className="h-4 w-4 text-muted" />}
                    <span>{soundOn ? 'TACTICAL AUDIO: ON' : 'TACTICAL AUDIO: OFF'}</span>
                  </button>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="relative z-10 flex-1 w-full flex flex-col pt-[58px]">
        <EmailBanner />
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="relative z-10 brutal-border-t bg-ink py-4 mt-auto">
        <div className="max-w-[1600px] mx-auto px-6 lg:px-12 flex flex-col md:flex-row justify-between items-center gap-2 md:gap-6">
          <div className="flex items-center">
            <img src="/logo.png" alt="Dockline Logo" className="h-5 object-contain opacity-50 grayscale hover:opacity-100 hover:grayscale-0 transition-all" />
          </div>
          <p className="text-[10px] text-muted font-mono uppercase tracking-widest">
            © {new Date().getFullYear()} DOCKLINE. ALL RIGHTS RESERVED.
          </p>
          <div className="flex gap-8 text-[10px] font-mono uppercase tracking-widest text-muted">
            <Link to="/settlement" className="hover:text-white transition-colors">Settlement</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link to="/contact" className="hover:text-white transition-colors">Contact</Link>
          </div>
        </div>
      </footer>

      <Toaster />
    </div>
  );
}
