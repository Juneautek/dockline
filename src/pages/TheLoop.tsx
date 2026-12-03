import React,{ useState,useEffect } from 'react';
import { motion,AnimatePresence } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MapPin,FileText,Calendar,ExternalLink,
  Image as ImageIcon,Link as LinkIcon,Upload as UploadIcon,X as XIcon,
  DollarSign,Anchor,Activity,Wind,Plus,Repeat,MessageSquare,Heart,Share2,Quote,Check,Radio,Send,
  Bookmark,Search,Tag,Flag
} from 'lucide-react';
import { loopPosts as staticLoopPosts,harbors,withSamples } from '../data';
import { requestSignIn } from '../lib/session';
import { api } from '../lib/api';
import { usePolling } from '../lib/hooks';
import { useAuth } from '../AuthContext';
import DynamicTideClock from '../components/TideClock';
import { Collapsible, wideScreen } from '../components/dashboard';
import { playVhfSquelch,playRadioClick } from '../utils/audio';
import { toast } from '../lib/toast';
import { normalizeHttpUrl } from '../lib/utils';
import { downscaleImage } from '../lib/image';
import { friendlyError } from '../lib/errors';

// A price typed as "1.85" or "$1.85" reads as dollars per pound; anything with its own unit ("$2.10/lb", "$6 each") is left alone.
function formatPrice(raw: string) {
  const s = String(raw ?? '').trim();
  const m = s.match(/^\$?\s*(\d+(?:\.\d+)?)\s*(\/\s*\w+)?$/);
  return m ? `$${m[1]}${m[2] ? m[2].replace(/\s/g, '') : '/lb'}` : s;
}

function formatRelativeTime(dateString: string) {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString; // fallback
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 45) return 'now'; // also covers small clock differences between devices
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays}d`;
  
  return date.toLocaleDateString();
}


function FisheryAnnouncements() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPdf, setSelectedPdf] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAnnouncements() {
      try {
        const res = await fetch('/api/feeds/adfg');
        if (!res.ok) throw new Error("Failed to fetch RSS data");
        
        const data = await res.json();
        if (data.status === 'ok' && data.items) {
          const feeds = data.items.slice(0, 5).map((item: any, idx: number) => ({
            id: idx,
            title: item.title || 'Announcement',
            link: item.link ? item.link.replace('http://', 'https://') : '#',
            pubDate: item.pubDate || 'Recent',
            description: item.title || 'Fisheries Announcement'
          }));
          
          setAnnouncements(feeds);
          setLoading(false);
          return; // Success!
        }
      } catch (error) {
        // Silently consume the error if it fails and fallback to the static list
        console.error("Failed to load ADFG announcements:", error);
      }
      
      // The live feed is unavailable; the card below links to ADF&G's own news page instead of showing stale items.
      setAnnouncements([]);
      setLoading(false);
    }
    fetchAnnouncements();
  }, []);

  if (loading) {
     return (
       <div className="mb-4">
         <h3 className="text-lg font-display uppercase text-maritime mb-2 leading-none">ADF&G ANNOUNCEMENTS</h3>
         <div className="animate-pulse h-32 bg-surface brutal-border w-full"></div>
       </div>
     );
  }

  if (announcements.length === 0) {
    return (
      <div className="mb-4">
        <h3 className="text-lg font-display uppercase text-maritime mb-2 leading-none">ADF&G ANNOUNCEMENTS</h3>
        <div className="brutal-border p-4 bg-surface text-center">
           <p className="text-muted font-mono text-xs uppercase tracking-widest mb-3">Announcements are unavailable right now.</p>
           <a
             href="https://www.adfg.alaska.gov/index.cfm?adfg=CommercialByFisheryNews.main"
             target="_blank"
             rel="noopener noreferrer"
             className="text-maritime font-mono text-[10px] uppercase tracking-widest underline underline-offset-2 hover:text-white transition-colors"
           >
             Open ADF&amp;G commercial fisheries news
           </a>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4">
        <h3 className="text-lg font-display uppercase text-maritime mb-2 leading-none">ADF&G ANNOUNCEMENTS</h3>
        <div className="brutal-border bg-surface divide-y divide-line">
          {announcements.map((ann) => (
            <button
              key={ann.id}
              onClick={() => setSelectedPdf(ann.link)}
              className="w-full px-3 py-2 hover:bg-ink transition-colors group flex items-center gap-3 text-left"
            >
              <FileText className="h-4 w-4 text-maritime shrink-0" />
              <span className="font-mono text-[10px] text-muted uppercase tracking-widest shrink-0 w-24">
                {ann.pubDate ? new Date(ann.pubDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent'}
              </span>
              <span className="font-sans text-sm text-white leading-snug group-hover:text-maritime transition-colors line-clamp-2 flex-1">{ann.title}</span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-maritime flex items-center gap-1 shrink-0">PDF <ExternalLink className="h-3 w-3" /></span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedPdf && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/90 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-surface brutal-border w-full max-w-5xl h-[90vh] flex flex-col relative"
            >
              <div className="p-4 flex justify-between items-center brutal-border-b bg-ink">
                <h3 className="font-display text-2xl text-maritime uppercase truncate mr-4">OFFICIAL DOCUMENT</h3>
                <div className="flex gap-4 flex-shrink-0">
                  <a href={selectedPdf} target="_blank" rel="noreferrer" className="text-muted hover:text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-1">
                    OPEN NEW TAB <ExternalLink className="h-3 w-3" />
                  </a>
                  <button 
                    onClick={() => setSelectedPdf(null)}
                    className="text-white hover:text-maritime font-mono text-[10px] uppercase tracking-widest transition-colors bg-surface px-3 py-1 brutal-border"
                  >
                    CLOSE [X]
                  </button>
                </div>
              </div>
              <div className="flex-1 w-full bg-[#333333] relative">
                 <iframe 
                   src={`https://docs.google.com/viewer?url=${encodeURIComponent(selectedPdf)}&embedded=true`}
                   className="w-full h-full border-none absolute inset-0" 
                   title="PDF Document" 
                 />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

function CoastGuardUpdates({ bare = false }: { bare?: boolean }) {
  const [updates, setUpdates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUSCGNews() {
      try {
        const res = await fetch('/api/feeds/uscg');
        if (!res.ok) throw new Error("Failed to fetch RSS data");
        
        const data = await res.json();
        if (data.status !== 'ok') throw new Error("Feed returned an error");
        
        const items = data.items.slice(0, 4).map((item: any, idx: number) => {
          // Google News titles end with " - Publisher"; show the publisher separately.
          let titleStr = item.title || 'USCG Update';
          const lastDash = titleStr.lastIndexOf(' - ');
          if (lastDash !== -1) titleStr = titleStr.substring(0, lastDash);

          return {
            id: `uscg-${idx}`,
            title: titleStr,
            source: item.source || null,
            link: item.link,
            pubDate: item.pubDate,
          };
        });
        
        setUpdates(items);
        setLoading(false);
      } catch (error) {
        // No invented headlines: show nothing and let the card link to the Coast Guard's own newsroom.
        console.error("Failed to load USCG updates:", error);
        setUpdates([]);
        setLoading(false);
      }
    }
    fetchUSCGNews();
  }, []);

  if (loading) {
     return (
       <div className="mb-4">
         {!bare && <h3 className="text-lg font-display uppercase text-maritime mb-2 leading-none">USCG ALASKA UPDATES</h3>}
         <div className="animate-pulse h-32 bg-surface brutal-border w-full"></div>
       </div>
     );
  }

  if (updates.length === 0) {
    return (
      <div className="mb-4">
        {!bare && <h3 className="text-lg font-display uppercase text-maritime mb-2 leading-none">USCG ALASKA UPDATES</h3>}
        <div className="brutal-border p-4 bg-surface text-center">
          <p className="text-muted font-mono text-xs uppercase tracking-widest mb-3">Updates are unavailable right now.</p>
          <a
            href="https://www.news.uscg.mil/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-maritime font-mono text-[10px] uppercase tracking-widest underline underline-offset-2 hover:text-white transition-colors"
          >
            Open the Coast Guard newsroom
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-4">
      {!bare && <h3 className="text-lg font-display uppercase text-maritime mb-2 leading-none">USCG ALASKA UPDATES</h3>}
      <div className="brutal-border bg-surface divide-y divide-line">
        {updates.map((update) => (
          <a
            key={update.id}
            href={update.link}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 hover:bg-ink transition-colors group flex flex-col gap-0.5"
          >
            <h4 className="font-sans text-xs font-bold text-white leading-snug group-hover:text-maritime transition-colors line-clamp-2">{update.title}</h4>
            <div className="font-mono text-[9px] text-muted uppercase tracking-widest truncate">
              {update.pubDate ? new Date(update.pubDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recent'}
              {update.source ? ` · ${update.source}` : ''}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

function LiveHarborWeatherTicker({ bare = false }: { bare?: boolean }) {
  const [weatherReports, setWeatherReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');

  const REGIONS = ['ALL', 'PACIFIC / AK', 'NORTHEAST', 'GULF COAST'];

  useEffect(() => {
    async function fetchWeather() {
      const keyHarbors = [
        // Pacific & Alaska
        { name: 'Dutch Harbor', state: 'AK', region: 'PACIFIC / AK', lat: 53.8967, lon: -166.5399 },
        { name: 'Kodiak', state: 'AK', region: 'PACIFIC / AK', lat: 57.7900, lon: -152.4072 },
        { name: 'Westport', state: 'WA', region: 'PACIFIC / AK', lat: 46.8906, lon: -124.1038 },
        { name: 'Newport', state: 'OR', region: 'PACIFIC / AK', lat: 44.6368, lon: -124.0535 },
        { name: 'Eureka', state: 'CA', region: 'PACIFIC / AK', lat: 40.8021, lon: -124.1637 },
        // Northeast
        { name: 'Portland', state: 'ME', region: 'NORTHEAST', lat: 43.6591, lon: -70.2568 },
        { name: 'Gloucester', state: 'MA', region: 'NORTHEAST', lat: 42.6159, lon: -70.6620 },
        { name: 'New Bedford', state: 'MA', region: 'NORTHEAST', lat: 41.6362, lon: -70.9342 },
        { name: 'Point Judith', state: 'RI', region: 'NORTHEAST', lat: 41.3615, lon: -71.4889 },
        { name: 'Cape May', state: 'NJ', region: 'NORTHEAST', lat: 38.9351, lon: -74.9060 },
        // Gulf Coast
        { name: 'Houma', state: 'LA', region: 'GULF COAST', lat: 29.5958, lon: -90.7195 },
        { name: 'Galveston', state: 'TX', region: 'GULF COAST', lat: 29.3013, lon: -94.7977 },
        { name: 'Bayou La Batre', state: 'AL', region: 'GULF COAST', lat: 30.4032, lon: -88.2486 },
        { name: 'Key West', state: 'FL', region: 'GULF COAST', lat: 24.5551, lon: -81.7800 },
      ];

      try {
        const results = await Promise.all(
          keyHarbors.map(async (h) => {
            try {
              const [wRes, mRes] = await Promise.all([
                fetch(`https://api.open-meteo.com/v1/forecast?latitude=${h.lat}&longitude=${h.lon}&current=temperature_2m,wind_speed_10m,wind_direction_10m&temperature_unit=fahrenheit&wind_speed_unit=kn&timezone=auto`),
                fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${h.lat}&longitude=${h.lon}&current=wave_height&length_unit=imperial&timezone=auto`).catch(() => null)
              ]);
              if (!wRes.ok) return null;
              const wData = await wRes.json();
              const mData = mRes && mRes.ok ? await mRes.json() : null;
              // No reading means no row. Never default to 0 kt, which would show as "CALM".
              const wind = wData.current?.wind_speed_10m;
              const airTemp = wData.current?.temperature_2m;
              if (typeof wind !== 'number' || typeof airTemp !== 'number') return null;
              const windSpeed = Math.round(wind);
              const waveHeight = mData?.current?.wave_height;

              return {
                ...h,
                windSpeed,
                temp: Math.round(airTemp),
                seas: typeof waveHeight === 'number' ? `${waveHeight.toFixed(1)} ft` : 'N/A',
                status: windSpeed >= 25 ? 'GALE' : windSpeed >= 15 ? 'CHOP' : 'CALM'
              };
            } catch {
              return null;
            }
          })
        );
        setWeatherReports(results.filter(Boolean));
      } catch (err) {
        console.error("Failed to load weather reports", err);
      } finally {
        setLoading(false);
      }
    }
    fetchWeather();
  }, []);

  if (loading) {
    return (
      <div className="brutal-border p-4 bg-surface animate-pulse mb-8">
        <div className="h-4 bg-white/20 w-2/3 mb-3"></div>
        <div className="space-y-2">
          <div className="h-8 bg-white/10 w-full"></div>
          <div className="h-8 bg-white/10 w-full"></div>
        </div>
      </div>
    );
  }

  if (weatherReports.length === 0) {
    return (
      <div className="mb-4">
        {!bare && <h3 className="text-xl font-display uppercase text-maritime flex items-center gap-2 mb-3">
          <Wind className="h-5 w-5" /> HARBOR SEA STATES
        </h3>}
        <div className="brutal-border p-4 bg-surface font-mono text-[10px] uppercase tracking-widest text-muted">
          Live conditions are unavailable right now. Check the NOAA marine forecast before leaving the dock.
        </div>
      </div>
    );
  }

  const displayedReports = selectedRegion === 'ALL'
    ? weatherReports
    : weatherReports.filter(r => r.region === selectedRegion);

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        {!bare && <h3 className="text-lg font-display uppercase text-maritime flex items-center gap-2 leading-none">
          <Wind className="h-4 w-4" /> HARBOR SEA STATES
        </h3>}
        <span className="font-mono text-[9px] uppercase tracking-widest text-muted">LIVE METEO • OPEN-METEO MODEL</span>
      </div>

      {/* Region Selector Pills */}
      <div className="flex flex-wrap gap-1 mb-2">
        {REGIONS.map(reg => (
          <button
            key={reg}
            onClick={() => setSelectedRegion(reg)}
            className={`px-2.5 py-1 font-mono text-[9px] uppercase tracking-widest border transition-colors ${
              selectedRegion === reg
                ? 'bg-maritime text-ink border-maritime font-bold'
                : 'bg-surface text-muted border-line hover:text-white hover:border-muted'
            }`}
          >
            {reg}
          </button>
        ))}
      </div>

      <div className="brutal-border bg-surface divide-y divide-line max-h-[260px] overflow-y-auto">
        {displayedReports.map((report) => {
          const isGale = report.status === 'GALE';
          const isChop = report.status === 'CHOP';
          return (
            <div key={report.name} className="px-3 py-1.5 hover:bg-ink transition-colors flex items-center justify-between">
              <div>
                <div className="font-mono text-xs text-white uppercase tracking-widest font-bold">
                  {report.name}, {report.state}
                </div>
                <div className="font-mono text-[10px] text-muted tracking-widest mt-0.5">
                  {report.temp}°F • SEAS {report.seas}
                </div>
              </div>
              <div className="text-right">
                <div className={`font-mono text-xs font-bold uppercase tracking-widest ${isGale ? 'text-red-400' : isChop ? 'text-yellow-400' : 'text-maritime'}`}>
                  {report.windSpeed} KT
                </div>
                <span className={`font-mono text-[9px] uppercase tracking-widest px-1.5 py-0.5 border ${isGale ? 'border-red-400 text-red-400' : isChop ? 'border-yellow-400 text-yellow-400' : 'border-maritime text-maritime'}`}>
                  {report.status}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ExVesselPriceBoard({ bare = false }: { bare?: boolean }) {
  const { user } = useAuth();
  const [marketData, setMarketData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    species: '',
    price: '',
    market: '',
    location: '',
    trend: 'FIRM'
  });

  // Price reports are posts flagged as such; load them and keep them fresh.
  const priceFeed = usePolling(() => api.get<{ posts: any[] }>('/api/posts?limit=200'), 30_000);
  useEffect(() => {
    if (!priceFeed.data) {
      if (priceFeed.error) setLoading(false);
      return;
    }
    const reports = priceFeed.data.posts
      .filter((p) => p.isPriceReport && p.priceData)
      .map((p) => ({ ...p.priceData, reportedAt: p.postedAt || null }));
    reports.sort((a, b) => String(b.reportedAt || '').localeCompare(String(a.reportedAt || '')));
    setMarketData(reports.slice(0, 30));
    setLoading(false);
  }, [priceFeed.data, priceFeed.error]);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.species || !formData.price || !formData.location) return;
    setSubmitting(true);
    
    const formattedPrice = formData.price.startsWith('$') ? formData.price : `$${formData.price}`;
    const cleanPrice = formattedPrice.includes('/lb') ? formattedPrice : `${formattedPrice}/lb`;

    try {
      // Who the report is from is set by the server, from the signed-in account.
      await api.post('/api/posts', {
        content: `DOCK PRICE REPORT: ${formData.species.toUpperCase()} paying ${cleanPrice} at ${formData.location}. Buyer: ${formData.market || 'Dock tender'}. Market trend: ${formData.trend}.`,
        tags: ['PRICEREPORT', formData.species.replace(/\s+/g, '').toUpperCase()],
        isPriceReport: true,
        priceData: {
          species: formData.species,
          price: cleanPrice,
          market: formData.market || 'Local Offloader',
          location: formData.location,
          trend: formData.trend
        },
      });
      await priceFeed.reload();

      setIsModalOpen(false);
      setFormData({ species: '', price: '', market: '', location: '', trend: 'FIRM' });
    } catch (err) {
      console.error("Failed to post price report:", err);
      toast(`Failed to submit price report. ${friendlyError(err)}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredData = marketData.filter(item => {
    if (selectedCategory === 'ALL') return true;
    const name = (item.species || '').toLowerCase();
    if (selectedCategory === 'SALMON') return name.includes('salmon') || name.includes('sockeye') || name.includes('coho') || name.includes('chinook');
    if (selectedCategory === 'CRAB') return name.includes('crab') || name.includes('dungeness') || name.includes('tanner') || name.includes('king');
    if (selectedCategory === 'HALIBUT') return name.includes('halibut') || name.includes('blackcod') || name.includes('sablefish') || name.includes('cod');
    if (selectedCategory === 'SHELLFISH') return name.includes('shrimp') || name.includes('scallop') || name.includes('lobster') || name.includes('clam');
    return true;
  });

  if (loading) {
    return (
      <div className="brutal-border p-4 bg-surface animate-pulse">
        <div className="h-4 bg-white/20 w-1/2 mb-4"></div>
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-8 bg-white/10 w-full"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="brutal-border bg-surface p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-maritime" />
          <h3 className="text-xl font-display uppercase text-white tracking-wide">{bare ? 'REPORTS' : 'EX-VESSEL PRICES'}</h3>
        </div>
        <button
          onClick={() => {
            if (!user) {
              requestSignIn();
              return;
            }
            setIsModalOpen(true);
            playRadioClick();
          }}
          className="bg-maritime text-ink px-2.5 py-1 font-mono text-[10px] uppercase font-bold tracking-widest hover:bg-white transition-colors flex items-center gap-1"
        >
          <Plus className="h-3 w-3" /> REPORT
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1 mb-4 border-b border-line pb-2">
        {['ALL', 'SALMON', 'CRAB', 'HALIBUT', 'SHELLFISH'].map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setSelectedCategory(cat);
              playRadioClick();
            }}
            className={`font-mono text-[9px] uppercase tracking-widest px-2 py-1 transition-colors ${selectedCategory === cat ? 'bg-maritime text-ink font-bold' : 'text-muted hover:text-white'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Price Rows */}
      <div className="flex flex-col gap-3">
        {filteredData.length === 0 && (
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed py-4 text-center">
            {marketData.length === 0
              ? 'No price reports yet. Be the first to report what your dock is paying.'
              : 'No reports in this category yet.'}
          </p>
        )}
        {filteredData.slice(0, 6).map((item, idx) => {
          const isUp = item.trend === 'RISING';
          const isDown = item.trend === 'EASING';
          return (
            <div key={idx} className="flex flex-col group border-b border-line/50 pb-2.5 last:border-0 last:pb-0">
              <div className="flex justify-between items-start mb-0.5">
                <span className="font-mono text-xs text-white uppercase tracking-wider group-hover:text-maritime transition-colors font-bold">
                  {item.species}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-lg text-maritime">{formatPrice(item.price)}</span>
                  <span className={`font-mono text-[8px] uppercase tracking-widest px-1 py-0.5 border ${isUp ? 'border-green-400 text-green-400' : isDown ? 'border-red-400 text-red-400' : 'border-line text-muted'}`}>
                    {item.trend || 'FIRM'}
                  </span>
                </div>
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono text-muted uppercase tracking-widest">
                <span className="truncate max-w-[150px]">
                  {item.location}{item.reportedAt ? ` · ${formatRelativeTime(item.reportedAt)}` : ''}
                </span>
                <span className="truncate max-w-[120px] text-neutral-400">{item.market}</span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-4 font-mono text-[9px] uppercase tracking-widest text-muted leading-relaxed">
        Prices are reported by fleet members and are not verified. Confirm with your buyer.
      </p>

      {/* Report Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/90 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-surface brutal-border w-full max-w-md p-6 relative"
            >
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-line">
                <h4 className="font-display text-2xl uppercase text-white flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-maritime" /> REPORT DOCK PRICE
                </h4>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-muted hover:text-white font-mono text-xs uppercase"
                >
                  [X]
                </button>
              </div>

              <form onSubmit={handleReportSubmit} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="loop-species-target" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Species / Target</label>
                  <input id="loop-species-target"
                    type="text"
                    required
                    placeholder="e.g. Bristol Bay Sockeye, Dungeness Crab"
                    value={formData.species}
                    onChange={(e) => setFormData(prev => ({ ...prev, species: e.target.value }))}
                    className="w-full bg-ink brutal-border p-2.5 text-white font-mono text-xs outline-none focus:border-maritime"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="loop-price-per-lb" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Price per lb</label>
                    <input id="loop-price-per-lb"
                      type="text"
                      required
                      placeholder="e.g. 1.85 or $4.20/lb"
                      value={formData.price}
                      onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                      className="w-full bg-ink brutal-border p-2.5 text-white font-mono text-xs outline-none focus:border-maritime"
                    />
                  </div>
                  <div>
                    <label htmlFor="loop-market-trend" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Market Trend</label>
                    <select id="loop-market-trend"
                      value={formData.trend}
                      onChange={(e) => setFormData(prev => ({ ...prev, trend: e.target.value }))}
                      className="w-full bg-ink brutal-border p-2.5 text-white font-mono text-xs outline-none focus:border-maritime"
                    >
                      <option value="RISING">▲ RISING</option>
                      <option value="FIRM">● FIRM</option>
                      <option value="EASING">▼ EASING</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="loop-harbor-port" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Harbor / Port</label>
                  <input id="loop-harbor-port"
                    type="text"
                    required
                    placeholder="e.g. Kodiak, Dutch Harbor, Newport OR"
                    value={formData.location}
                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full bg-ink brutal-border p-2.5 text-white font-mono text-xs outline-none focus:border-maritime"
                  />
                </div>

                <div>
                  <label htmlFor="loop-buyer-processor" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Buyer / Processor</label>
                  <input id="loop-buyer-processor"
                    type="text"
                    placeholder="e.g. Trident, Silver Bay, Cash Buyer"
                    value={formData.market}
                    onChange={(e) => setFormData(prev => ({ ...prev, market: e.target.value }))}
                    className="w-full bg-ink brutal-border p-2.5 text-white font-mono text-xs outline-none focus:border-maritime"
                  />
                </div>

                <div className="flex gap-3 mt-4 pt-4 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 brutal-border bg-ink text-white font-mono text-xs uppercase tracking-widest py-3 hover:bg-surface transition-colors"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-maritime text-ink font-mono text-xs uppercase tracking-widest font-bold py-3 hover:bg-white transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'TRANSMITTING...' : 'BROADCAST PRICE'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function TheLoop() {
  const { user, role } = useAuth();
  const [newPost, setNewPost] = useState('');
  const [newPostImage, setNewPostImage] = useState('');
  const [newPostImageBlob, setNewPostImageBlob] = useState<Blob | null>(null);
  const [newPostImageFile, setNewPostImageFile] = useState<File | null>(null);
  const [newPostLink, setNewPostLink] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [isPriceReport, setIsPriceReport] = useState(false);
  const [priceData, setPriceData] = useState({ species: '', price: '', market: '', location: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [localReplies, setLocalReplies] = useState<Record<string, any[]>>({});
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [uploadProgress, setUploadProgress] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  
  // Bluesky Interface States
  const [activeFeedTab, setActiveFeedTab] = useState<'discover' | 'dispatch' | 'prices' | 'official' | 'popular' | 'saved'>('discover');
  const [quotingPost, setQuotingPost] = useState<any | null>(null);
  const [composerFocus, setComposerFocus] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const [viewedAt, setViewedAt] = useState(() => Date.now());
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [repostMenuOpenId, setRepostMenuOpenId] = useState<string | null>(null);

  // Search & Filter States (Phase 1)
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);
  // Saved posts live on the account when you are signed in, so they follow you to another device. Signed out, and for the built-in
  // example posts (which are not real posts), they are kept in this browser only.
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('downunder_saved_dispatches');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });
  const persistLocalSaved = (ids: Set<string>) => {
    try { localStorage.setItem('downunder_saved_dispatches', JSON.stringify(Array.from(ids))); } catch (e) { console.error('Failed to keep saved posts in this browser', e); }
  };
  const [pendingSaves, setPendingSaves] = useState<Record<string, boolean>>({}); // shown at once while the server catches up
  const savedFeed = usePolling(
    () => (user ? api.get<{ posts: any[] }>('/api/saved-posts') : Promise.resolve({ posts: [] as any[] })),
    user ? 60_000 : null,
    [user?.id]
  );
  const serverSaved: any[] = React.useMemo(() => savedFeed.data?.posts ?? [], [savedFeed.data]);
  const savedPostIds = React.useMemo(() => {
    const ids = new Set<string>([...localSavedIds, ...serverSaved.map((p) => p.id)]);
    for (const [id, on] of Object.entries(pendingSaves)) { if (on) ids.add(id); else ids.delete(id); }
    return ids;
  }, [localSavedIds, serverSaved, pendingSaves]);

  // Marine VHF Channel States (Phase 3)
  const [vhfChannel, setVhfChannel] = useState<string | null>(null);
  const [showVhfSelector, setShowVhfSelector] = useState(false);

  const toggleSavePost = async (postId: string) => {
    const onAccount = !!user && !staticLoopPosts.some((p) => p.id === postId);
    if (!onAccount) {
      setLocalSavedIds((prev) => {
        const next = new Set(prev);
        if (next.has(postId)) next.delete(postId); else next.add(postId);
        persistLocalSaved(next);
        return next;
      });
      return;
    }
    const wasSaved = savedPostIds.has(postId);
    setPendingSaves((p) => ({ ...p, [postId]: !wasSaved }));
    try {
      if (wasSaved) await api.del(`/api/saved-posts/${postId}`);
      else await api.put(`/api/saved-posts/${postId}`, {});
      await savedFeed.reload();
    } catch (err) {
      toast(`Couldn't update your saved posts. ${friendlyError(err)}`, 'error');
    } finally {
      setPendingSaves((p) => { const { [postId]: _drop, ...rest } = p; return rest; });
    }
  };

  // The first time someone signs in on a browser that already has saved posts, move those onto their account.
  useEffect(() => {
    if (!user) return;
    const real = [...localSavedIds].filter((id) => !staticLoopPosts.some((p) => p.id === id));
    if (!real.length) return;
    let cancelled = false;
    (async () => {
      for (const id of real) { try { await api.put(`/api/saved-posts/${id}`, {}); } catch { /* a post that no longer exists is skipped */ } }
      if (cancelled) return;
      setLocalSavedIds((prev) => { const next = new Set([...prev].filter((id) => !real.includes(id))); persistLocalSaved(next); return next; });
      await savedFeed.reload();
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleTagClick = (tag: string) => {
    const cleanTag = tag.replace(/^#/, '').toUpperCase();
    if (activeTagFilter?.toUpperCase() === cleanTag) {
      setActiveTagFilter(null);
    } else {
      setActiveTagFilter(cleanTag);
      const feedEl = document.getElementById('fleet-dispatch-feed');
      if (feedEl) {
        feedEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  // Admin moderation states
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  
  const [aggregatorNews, setAggregatorNews] = useState<any[]>([]);

  useEffect(() => {
    if (role !== 'admin') return;
    async function fetchAggregator() {
      try {
        const res = await fetch('/api/feeds/fishing-news');
        if (!res.ok) throw new Error("Failed to fetch RSS data");
        const data = await res.json();
        if (data.status !== 'ok') throw new Error("Feed returned an error");
        
        const items = data.items.slice(0, 5).map((item: any, idx: number) => {
          // Google News titles end with " - Publisher"
          let titleStr = item.title || 'Commercial Fishing News';
          const lastDash = titleStr.lastIndexOf(' - ');
          if (lastDash !== -1) titleStr = titleStr.substring(0, lastDash);
          let publisher = item.source || item.author || 'Commercial Fishing News';
          
          const articleUrl = item.link || '#';
          const pubDate = item.pubDate || new Date().toISOString();
          
          let imageUrl = item.thumbnail || (item.enclosure?.link) || null;
          if (!imageUrl) {
            const imgMatch = (item.description || item.content || '').match(/<img[^>]+src="([^">]+)"/);
            if (imgMatch) {
              imageUrl = imgMatch[1];
            } else {
              const lowerTitle = titleStr.toLowerCase();
              if (lowerTitle.includes('crab')) imageUrl = 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=800&auto=format&fit=crop';
              else if (lowerTitle.includes('salmon')) imageUrl = 'https://images.unsplash.com/photo-1590165482156-f56f1dc77c90?q=80&w=800&auto=format&fit=crop';
              else if (lowerTitle.includes('halibut') || lowerTitle.includes('groundfish')) imageUrl = 'https://images.unsplash.com/photo-1534045330374-1262d140e1b6?q=80&w=800&auto=format&fit=crop';
              else if (lowerTitle.includes('boat') || lowerTitle.includes('vessel')) imageUrl = 'https://images.unsplash.com/photo-1589988225091-88fc7c0ddc29?q=80&w=800&auto=format&fit=crop';
            }
          }
          let summary = (item.description || '').replace(/<[^>]+>/g, '').trim();
          if (summary.length > 200) summary = summary.substring(0, 200) + '...';
          
          return {
            id: `news-${idx}`,
            publisher,
            title: titleStr.toUpperCase(),
            summary,
            linkUrl: articleUrl,
            imageUrl,
            postedAt: new Date(pubDate).toISOString(),
          };
        });
        setAggregatorNews(items);
      } catch (error) {
        console.error("Aggregator API failed", error);
      }
    }
    fetchAggregator();
  }, [role]);

  const handlePublishNews = async (newsItem: any) => {
    setIsSubmitting(true);
    try {
      // Only admins may publish as a news source; the server enforces that.
      await api.post('/api/posts', {
        publisher: { name: newsItem.publisher },
        content: `${newsItem.title}\n\n${newsItem.summary}`,
        tags: ['NEWS', 'COMMERCIALFISHING'],
        imageUrl: newsItem.imageUrl || undefined,
        linkUrl: newsItem.linkUrl || undefined,
      });
      await feed.reload();
      setAggregatorNews(prev => prev.filter(n => n.id !== newsItem.id));
    } catch (err) {
      console.error(err);
      toast(`Failed to publish news. ${friendlyError(err)}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // The feed: loaded now and every 20 seconds (admins also get posts awaiting approval; the server decides).
  const feed = usePolling(() => api.get<{ posts: any[] }>('/api/posts?limit=200'), 20_000, [user?.id, role]);

  // A shared link (/the-loop?post=ID) opens on that post, even when it is older than the feed shows.
  const [searchParams, setSearchParams] = useSearchParams();
  const focusId = searchParams.get('post');
  const focused = usePolling(
    () => (focusId ? api.get<{ post: any }>(`/api/posts/${encodeURIComponent(focusId)}`).catch(() => ({ post: null })) : Promise.resolve(null)),
    null,
    [focusId, user?.id]
  );
  const focusedPost: any = focusId && focused.data?.post?.id === focusId ? focused.data.post : null;
  const feedPosts: any[] = React.useMemo(() => {
    const posts: any[] = feed.data?.posts ?? [];
    return focusedPost && !posts.some((p) => p.id === focusedPost.id) ? [focusedPost, ...posts] : posts;
  }, [feed.data, focusedPost]);

  // Which posts the signed-in user has liked comes back from the server with each post.
  useEffect(() => {
    if (!user) {
      setLikedPosts(new Set());
      return;
    }
    setLikedPosts(new Set(feedPosts.filter((p: any) => p.likedByMe).map((p: any) => p.id)));
  }, [feedPosts, user]);

  const fbPosts = React.useMemo(() => {
    // Built-in example posts only appear while the feed is quiet.
    const combined = withSamples(feedPosts, staticLoopPosts as any[], 5);
    const unique = Array.from(new Map(combined.map(item => [item.id, item])).values());
    unique.sort((a, b) => {
      if (a.postedAt && b.postedAt) return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
      if (a.postedAt) return -1;
      if (b.postedAt) return 1;
      return 0;
    });
    return unique;
  }, [feedPosts]);

  // How many to draw: a page at a time, but always the post a shared link points at.
  const filteredFeedPosts = React.useMemo(() => {
    let posts = fbPosts;

    // Tab Filter
    if (activeFeedTab === 'prices') {
      posts = posts.filter(p => p.isPriceReport);
    } else if (activeFeedTab === 'dispatch') {
      posts = posts.filter(p => !p.isPriceReport && p.authorRole !== 'PUBLISHER');
    } else if (activeFeedTab === 'official') {
      posts = posts.filter(p => p.authorRole === 'PUBLISHER' || p.tags?.some((t: string) => ['NEWS', 'ADFG', 'NOAA', 'REGULATION', 'USCG'].includes(t.toUpperCase())));
    } else if (activeFeedTab === 'popular') {
      posts = [...posts].sort((a, b) => ((b.likes || 0) + (b.comments || 0)) - ((a.likes || 0) + (a.comments || 0)));
    } else if (activeFeedTab === 'saved') {
      // Saved posts older than the loaded feed come from the account's own list.
      const loaded = new Set(posts.map(p => p.id));
      posts = [...posts.filter(p => savedPostIds.has(p.id)), ...serverSaved.filter(p => !loaded.has(p.id) && savedPostIds.has(p.id))];
    }

    // Active Tag / Harbor Filter
    if (activeTagFilter) {
      const cleanTag = activeTagFilter.replace(/^#/, '').toLowerCase();
      posts = posts.filter(p => {
        const tagMatch = p.tags?.some((t: string) => t.toLowerCase() === cleanTag || t.toLowerCase().includes(cleanTag));
        const contentMatch = p.content?.toLowerCase().includes(`#${cleanTag}`) || p.content?.toLowerCase().includes(cleanTag);
        const harborMatch = p.harborId?.toLowerCase().includes(cleanTag);
        const vhfMatch = p.vhfChannel && `vhf${p.vhfChannel}`.toLowerCase() === cleanTag;
        return tagMatch || contentMatch || harborMatch || vhfMatch;
      });
    }

    // Real-Time Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      posts = posts.filter(p => {
        const matchContent = p.content?.toLowerCase().includes(q);
        const matchAuthor = p.authorName?.toLowerCase().includes(q);
        const matchRole = p.authorRole?.toLowerCase().includes(q);
        const matchTags = p.tags?.some((t: string) => t.toLowerCase().includes(q));
        const matchVhf = p.vhfChannel && (p.vhfChannel.includes(q) || `ch ${p.vhfChannel}`.includes(q) || `vhf ${p.vhfChannel}`.includes(q));
        const matchSpecies = p.priceData?.species?.toLowerCase().includes(q);
        const matchMarket = p.priceData?.market?.toLowerCase().includes(q);
        const matchLoc = p.priceData?.location?.toLowerCase().includes(q);
        return matchContent || matchAuthor || matchRole || matchTags || matchVhf || matchSpecies || matchMarket || matchLoc;
      });
    }

    return posts;
  }, [fbPosts, activeFeedTab, activeTagFilter, searchQuery, savedPostIds, serverSaved]);

  // A page at a time. The post a shared link points at is always among them.
  const shownPosts = React.useMemo(() => {
    const head = filteredFeedPosts.slice(0, visibleCount);
    const pinned = focusId ? filteredFeedPosts.find((p) => p.id === focusId) : null;
    return pinned && !head.includes(pinned) ? [...head, pinned] : head;
  }, [filteredFeedPosts, visibleCount, focusId]);
  useEffect(() => { setVisibleCount(20); }, [activeFeedTab, activeTagFilter, searchQuery]);

  // Posts other people made after this page was opened or last refreshed by hand.
  const newSince = React.useMemo(() => feedPosts.filter((p: any) => {
    const t = Date.parse(p.postedAt ?? p.timestamp ?? '');
    return Number.isFinite(t) && t > viewedAt && p.authorId !== user?.id && !staticLoopPosts.some((x) => x.id === p.id);
  }).length, [feedPosts, viewedAt, user?.id]);

  // Built-in example posts are for show: they have no author to like, reply to or quote.
  const isExample = (id: string) => staticLoopPosts.some((p) => p.id === id);
  const exampleNotice = () => toast('That is an example post. Post something yourself to join the conversation.');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewPostImageFile(file);
    try {
      // Downsized in the browser first, so a phone photo uploads quickly.
      const { dataUrl, blob } = await downscaleImage(file, 1000, 0.8);
      setNewPostImage(dataUrl);
      setNewPostImageBlob(blob);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't use that image.");
      setNewPostImageFile(null);
      setNewPostImageBlob(null);
      e.target.value = '';
    }
  };

  const composerActive = composerFocus || newPost.length > 0 || showImageInput || showLinkInput || isPriceReport || showVhfSelector || !!quotingPost || !!vhfChannel || !!newPostImage;
  const canSubmit = user && (newPost.trim() || isPriceReport || newPostImage || quotingPost || vhfChannel) && (!isPriceReport || (priceData.species.trim() && priceData.price.trim()));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    if (quotingPost && isExample(quotingPost.id)) { exampleNotice(); return; }

    // Only web links are stored; the server checks again.
    const linkUrl = newPostLink.trim() ? normalizeHttpUrl(newPostLink) : null;
    if (newPostLink.trim() && !linkUrl) {
      toast("That link isn't a valid web address. Use an http or https link.");
      return;
    }
    // A chosen file is uploaded; a typed address is passed as a link.
    const typedImage = newPostImageBlob ? '' : newPostImage.trim();
    const typedImageUrl = typedImage ? normalizeHttpUrl(typedImage) : null;
    if (typedImage && !typedImageUrl) {
      toast("That image address isn't valid. Use an http or https link, or upload a file.");
      return;
    }

    setIsSubmitting(true);

    try {
      const extractedTags = newPost.match(/#[\w]+/g)?.map(t => t.slice(1)) || [];
      if (vhfChannel) {
        extractedTags.push(`VHF${vhfChannel}`);
        if (vhfChannel === '16') extractedTags.push('SAFETY_HAIL');
      }

      const imageUploadId = newPostImageBlob ? (await api.upload('image', newPostImageBlob, 'post.jpg')).id : undefined;

      // Who this is from is set by the server, from the signed-in account.
      await api.post('/api/posts', {
        content: newPost,
        tags: extractedTags,
        vhfChannel: vhfChannel || undefined,
        imageUploadId,
        imageUrl: typedImageUrl || undefined,
        linkUrl: linkUrl || undefined,
        isPriceReport,
        priceData: isPriceReport ? priceData : undefined,
        quotePostId: quotingPost?.id,
      });
      await feed.reload();
      
      setNewPost('');
      setNewPostImage('');
      setNewPostImageBlob(null);
      setNewPostImageFile(null);
      setNewPostLink('');
      setShowImageInput(false);
      setShowLinkInput(false);
      setIsPriceReport(false);
      setVhfChannel(null);
      setShowVhfSelector(false);
      setQuotingPost(null);
      setPriceData({ species: '', price: '', market: '', location: '' });
      if (fileInputRef.current) fileInputRef.current.value = '';
      playVhfSquelch();
    } catch (err) {
      console.error(err);
      toast(`Failed to post. ${friendlyError(err)}`, 'error');
    } finally {
      setIsSubmitting(false);
      setUploadProgress(false);
    }
  };

  const toggleLike = async (postId: string) => {
    if (!user) {
      requestSignIn();
      return;
    }
    if (isExample(postId)) { exampleNotice(); return; }
    playRadioClick();
    
    const isLiked = likedPosts.has(postId);
    
    // Optimistic UI update, undone if the server refuses
    setLikedPosts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });

    try {
      await api.post(`/api/posts/${postId}/like`);
      await feed.reload();
    } catch (err) {
      console.error("Like failed:", err);
      setLikedPosts(prev => {
        const newSet = new Set(prev);
        if (isLiked) {
          newSet.add(postId);
        } else {
          newSet.delete(postId);
        }
        return newSet;
      });
      toast(`Couldn't update your like. ${friendlyError(err)}`, 'error');
    }
  };

  const handleReplySubmit = async (postId: string) => {
    if (!replyText.trim() || !user) return;
    if (isExample(postId)) { exampleNotice(); return; }

    try {
      await api.post(`/api/posts/${postId}/replies`, { content: replyText });
      await feed.reload();
      setReplyingTo(null);
      setReplyText('');
    } catch (err) {
      console.error("Reply failed:", err);
      // Keep what they typed so nothing is lost.
      toast(`Your reply wasn't sent. ${friendlyError(err)}`, 'error');
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!user) return;
    if (window.confirm("Are you sure you want to delete this post?")) {
      try {
        await api.del(`/api/posts/${postId}`);
        await feed.reload();
      } catch (err) {
        console.error("Failed to delete post:", err);
        toast(`Failed to delete that post. ${friendlyError(err)}`, 'error');
      }
    }
  };

  const handleApprovePost = async (postId: string) => {
    if (!user || role !== 'admin') return;
    try {
      await api.post(`/api/admin/posts/${postId}/approve`);
      await feed.reload();
    } catch (err) {
      console.error("Failed to approve post:", err);
      toast(`Failed to approve that post. ${friendlyError(err)}`, 'error');
    }
  };

  const handleEditSubmit = async (postId: string) => {
    if (!user) return; // the server decides who may edit: the author, or an admin
    try {
      await api.patch(`/api/posts/${postId}`, { content: editContent });
      await feed.reload();
      setEditingPostId(null);
      setEditContent('');
    } catch (err) {
      console.error("Failed to update post:", err);
      toast(`Failed to save that edit. ${friendlyError(err)}`, 'error');
    }
  };

  // One repost per person per original post; the server enforces that and credits the original author.
  const handleDirectRepost = async (post: any) => {
    if (!user) {
      requestSignIn();
      return;
    }
    if (isExample(post.id)) { exampleNotice(); return; }

    setIsSubmitting(true);
    try {
      await api.post(`/api/posts/${post.id}/repost`);
      await feed.reload();
      setRepostMenuOpenId(null);
    } catch (err: any) {
      console.error(err);
      setRepostMenuOpenId(null);
      if (err?.code === 'already_reposted') toast('You have already reposted this.');
      else toast(`Failed to repost. ${friendlyError(err)}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartQuote = (post: any) => {
    if (!user) {
      requestSignIn();
      return;
    }
    if (isExample(post.id)) { exampleNotice(); return; }
    setQuotingPost(post);
    setRepostMenuOpenId(null);
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  const handleShare = async (postId: string) => {
    if (isExample(postId)) { exampleNotice(); return; }
    const url = `${window.location.origin}/the-loop?post=${postId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPostId(postId);
      setTimeout(() => setCopiedPostId(null), 2000);
    } catch {
      // Clipboard access can be refused (insecure page, privacy settings). Hand them the link instead.
      window.prompt('Copy this link to share the post:', url);
    }
  };

  const handleReport = async (post: any) => {
    if (!user) { requestSignIn(); return; }
    if (isExample(post.id)) { exampleNotice(); return; }
    if (!window.confirm('Report this post to the Dockline admins?')) return;
    try {
      await api.post(`/api/posts/${post.id}/report`, {});
      toast('Thanks. The admins will take a look.');
    } catch (e) {
      toast(`Couldn't send that report. ${friendlyError(e)}`, 'error');
    }
  };

  const clearFocus = () => {
    const p = new URLSearchParams(searchParams);
    p.delete('post');
    setSearchParams(p, { replace: true });
  };

  // Once the shared post is on screen: clear any filters hiding it, scroll to it, and warn if it is gone.
  useEffect(() => {
    if (!focusId || focused.loading) return;
    if (!focusedPost) {
      toast('That post is no longer available.');
      clearFocus();
      return;
    }
    setActiveFeedTab('discover');
    setActiveTagFilter(null);
    setSearchQuery('');
    // Jump (no animation, which a long page can interrupt), then once more after images and cards have settled.
    const jump = () => document.getElementById(`post-${focusId}`)?.scrollIntoView({ block: 'center' });
    const timers = [setTimeout(jump, 300), setTimeout(jump, 1500)];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId, focused.loading, focusedPost?.id]);

  // Harbors people are actually talking about: posts in the loaded feed that tag the harbor, newest day first.
  const trendingHarbors = React.useMemo(() => {
    const dayAgo = Date.now() - 24 * 3600_000;
    const rows = harbors.map((h) => {
      const tag = h.name.replace(/\s+/g, '').toUpperCase();
      const tagged = feedPosts.filter((p) => {
        const text = `${p.content ?? ''} ${(p.tags ?? []).join(' ')}`.toUpperCase().replace(/\s+/g, ' ');
        return text.includes(`#${tag}`);
      });
      const today = tagged.filter((p) => new Date(p.timestamp ?? p.postedAt ?? 0).getTime() >= dayAgo).length;
      return { harbor: h, total: tagged.length, today };
    });
    const busy = rows.filter((r) => r.total > 0).sort((a, b) => b.today - a.today || b.total - a.total);
    return (busy.length ? busy : rows).slice(0, 5);
  }, [feedPosts]);

  // Real activity in the loaded feed (the built-in example posts are not counted).
  const pulse = React.useMemo(() => {
    const dayAgo = Date.now() - 24 * 3600_000;
    const stamp = (p: any) => new Date(p.timestamp ?? p.postedAt ?? 0).getTime();
    const harborsTagged = harbors.filter((h) => {
      const tag = `#${h.name.replace(/\s+/g, '').toUpperCase()}`;
      return feedPosts.some((p) => `${p.content ?? ''} ${(p.tags ?? []).join(' ')}`.toUpperCase().replace(/\s+/g, ' ').includes(tag));
    }).length;
    return {
      today: feedPosts.filter((p) => stamp(p) >= dayAgo).length,
      prices: feedPosts.filter((p) => p.priceData).length,
      harbors: harborsTagged,
      total: feedPosts.length,
    };
  }, [feedPosts]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 py-3 w-full flex flex-col lg:flex-row gap-3 lg:gap-6">
      
      {/* Left Sidebar - Trending */}
      <div className="w-full lg:w-[300px] lg:shrink-0 lg:brutal-border-r lg:pr-6 flex flex-col gap-5 max-lg:contents">
        {/* On a phone the title comes first, then the feed, then these side widgets */}
        <div className="max-lg:order-1">
          <h2 className="text-3xl font-display uppercase text-white mb-2 leading-none">THE LOOP</h2>
          <p className="hidden lg:block text-muted font-mono text-xs uppercase tracking-widest leading-relaxed">
            Live updates, market prices, and crew requests from the docks.
          </p>
        </div>

        <div className="max-lg:order-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-display uppercase text-maritime leading-none">BUSY HARBORS</h3>
            {activeTagFilter && (
              <button
                onClick={() => setActiveTagFilter(null)}
                className="font-mono text-[9px] uppercase tracking-widest text-muted hover:text-white"
              >
                [RESET]
              </button>
            )}
          </div>
          <div className="flex flex-col gap-1">
            {trendingHarbors.map(({ harbor, total, today }) => {
              const tagStr = harbor.name.replace(/\s+/g, '').toUpperCase();
              const isActive = activeTagFilter?.replace(/^#/, '').toUpperCase() === tagStr;
              return (
                <button
                  key={harbor.id}
                  type="button"
                  onClick={() => handleTagClick(tagStr)}
                  className={`text-left brutal-border px-3 py-1.5 transition-all group flex items-center justify-between gap-2 ${
                    isActive ? 'bg-maritime text-ink border-maritime' : 'bg-surface hover:bg-ink'
                  }`}
                >
                  <span className={`font-mono text-xs uppercase tracking-widest font-bold truncate ${
                    isActive ? 'text-ink' : 'text-white group-hover:text-maritime'
                  }`}>
                    #{tagStr}
                  </span>
                  <span className={`font-mono text-[9px] uppercase tracking-widest shrink-0 ${isActive ? 'text-ink/80' : 'text-muted'}`}>
                    {total === 0 ? 'no posts' : today > 0 ? `${today} today` : `${total} ${total === 1 ? 'post' : 'posts'}`} · {harbor.state}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        
        <div className="max-lg:order-3 flex flex-col gap-3">
          <Collapsible id="loop-seastates" title="Harbor sea states" summary="live wind and seas at key harbors" defaultOpen={wideScreen()}><LiveHarborWeatherTicker bare /></Collapsible>
          <Collapsible id="loop-prices" title="Ex-vessel prices" summary="what docks are paying" defaultOpen={wideScreen()}><ExVesselPriceBoard bare /></Collapsible>
          <Collapsible id="loop-uscg" title="USCG Alaska updates" summary="Coast Guard news" defaultOpen={false}><CoastGuardUpdates bare /></Collapsible>
        </div>
      </div>

      {/* Main Feed */}
      <div className="w-full lg:flex-1 lg:min-w-0 flex flex-col max-lg:order-2">
        
        {/* Compose comes first; the dock briefing (tide clock, announcements) folds under it */}
        {/* Compose */}
        <div className="brutal-border bg-surface p-3 mb-3">
          {!user && (
            <div className="mb-2 p-2.5 bg-ink brutal-border border-maritime/40 flex flex-row items-center justify-between gap-3">
              <div>
                <div className="font-mono text-xs text-maritime uppercase tracking-widest font-bold mb-1 flex items-center gap-2">
                  <Radio className="h-3.5 w-3.5 animate-pulse text-maritime" /> FLEET TRANSMISSION DISPATCH
                </div>
                <p className="hidden sm:block font-sans text-xs text-neutral-300">
                  Sign in to broadcast live to the fleet, post ex-vessel price reports, quote messages, and connect with captains and crew.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await requestSignIn();
                  } catch (e) {
                    console.error("Sign in error:", e);
                  }
                }}
                className="bg-maritime text-ink font-mono text-[10px] uppercase font-bold tracking-widest px-5 py-2.5 whitespace-nowrap hover:bg-white transition-colors brutal-border shrink-0"
              >
                SIGN IN
              </button>
            </div>
          )}

          <div className="flex gap-4">
            <div className="h-9 w-9 brutal-border bg-ink flex-shrink-0 flex items-center justify-center text-white font-display text-lg relative overflow-hidden hidden sm:flex">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                (user?.displayName?.charAt(0) || '?')
              )}
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 flex-1" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setComposerFocus(false); }}>
              {/* Quoting Post Preview in Composer */}
              {quotingPost && (
                <div className="bg-ink/90 brutal-border p-3.5 border-l-4 border-l-maritime relative">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <Quote className="h-3.5 w-3.5 text-maritime" />
                      <span className="font-mono text-[10px] text-maritime uppercase tracking-widest font-bold">QUOTING BROADCAST</span>
                      <span className="font-mono text-xs text-white font-bold">@{quotingPost.authorName}</span>
                      <span className="font-mono text-[10px] text-muted uppercase tracking-widest">({quotingPost.authorRole})</span>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setQuotingPost(null)}
                      className="text-muted hover:text-white p-1"
                      title="Remove quote"
                    >
                      <XIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-neutral-300 font-sans text-xs line-clamp-2">{quotingPost.content}</p>
                </div>
              )}

              <div className="relative">
                <textarea
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value.substring(0, 1000))}
                  placeholder={user ? (quotingPost ? "ADD YOUR FLEET COMMENTARY..." : "BROADCAST TO THE FLEET...") : "LOGIN TO TRANSMIT TO THE FLEET..."}
                  disabled={!user}
                  maxLength={1000}
                  onFocus={() => setComposerFocus(true)}
                  rows={composerActive ? 3 : 1}
                  className={`w-full bg-transparent text-white placeholder-muted font-mono text-sm resize-none outline-none disabled:opacity-50 ${composerActive ? 'min-h-[72px]' : 'min-h-[28px]'}`}
                />
                {composerActive && <div className={`absolute bottom-0 right-0 font-mono text-[10px] ${newPost.length >= 1000 ? 'text-red-500' : 'text-muted'}`}>
                  {newPost.length}/1000
                </div>}
              </div>
              
              <AnimatePresence>
                {showImageInput && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-2 items-center">
                        <ImageIcon className="h-4 w-4 text-muted shrink-0" />
                        <input
                          type="text" inputMode="url" autoCapitalize="none" autoCorrect="off"
                          value={!newPostImageFile ? newPostImage : ''}
                          onChange={e => {
                            setNewPostImage(e.target.value);
                            setNewPostImageBlob(null);
                            setNewPostImageFile(null);
                          }}
                          placeholder="PASTE IMAGE URL OR UPLOAD..."
                          className="flex-1 bg-ink text-white p-2 font-mono text-xs outline-none focus:border-maritime brutal-border transition-colors disabled:opacity-50"
                          disabled={!user || !!newPostImageFile}
                        />
                        <button 
                          type="button" 
                          onClick={() => fileInputRef.current?.click()} 
                          className="bg-surface hover:bg-white hover:text-ink text-white p-2 border border-maritime transition-colors shrink-0"
                          title="Upload File"
                        >
                          <UploadIcon className="h-4 w-4" />
                        </button>
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleFileChange} 
                          accept="image/png, image/jpeg, image/webp" 
                          className="hidden" 
                        />
                      </div>
                      {newPostImageFile && (
                        <div className="flex items-center gap-2 text-xs font-mono text-maritime ml-6">
                          <span>Selected file: {newPostImageFile.name}</span>
                          <button type="button" onClick={() => { setNewPostImageFile(null); setNewPostImageBlob(null); setNewPostImage(''); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="hover:text-white">
                            <XIcon className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
                {showLinkInput && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="flex gap-2">
                      <LinkIcon className="h-4 w-4 text-muted shrink-0 mt-2" />
                      <input
                        type="text" inputMode="url" autoCapitalize="none" autoCorrect="off"
                        value={newPostLink}
                        onChange={e => setNewPostLink(e.target.value)}
                        placeholder="PASTE LINK URL..."
                        className="flex-1 bg-ink text-white p-2 font-mono text-xs outline-none focus:border-maritime brutal-border transition-colors disabled:opacity-50"
                        disabled={!user}
                      />
                    </div>
                  </motion.div>
                )}
                {isPriceReport && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="bg-ink p-4 brutal-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <label htmlFor="loop-species" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Species</label>
                        <input id="loop-species" 
                          type="text" 
                          value={priceData.species} 
                          onChange={(e) => setPriceData(prev => ({...prev, species: e.target.value}))} 
                          placeholder="e.g. Sockeye"
                          className="w-full bg-surface text-white p-2 font-sans text-sm focus:border-maritime brutal-border outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="loop-price" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Price</label>
                        <input id="loop-price" 
                          type="text" 
                          value={priceData.price} 
                          onChange={(e) => setPriceData(prev => ({...prev, price: e.target.value}))} 
                          placeholder="e.g. $1.85/lb"
                          className="w-full bg-surface text-white p-2 font-sans text-sm focus:border-maritime brutal-border outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="loop-market" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Market</label>
                        <input id="loop-market" 
                          type="text" 
                          value={priceData.market} 
                          onChange={(e) => setPriceData(prev => ({...prev, market: e.target.value}))} 
                          placeholder="e.g. Trident Seafoods"
                          className="w-full bg-surface text-white p-2 font-sans text-sm focus:border-maritime brutal-border outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="loop-location" className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1">Location</label>
                        <input id="loop-location" 
                          type="text" 
                          value={priceData.location} 
                          onChange={(e) => setPriceData(prev => ({...prev, location: e.target.value}))} 
                          placeholder="e.g. Bristol Bay"
                          className="w-full bg-surface text-white p-2 font-sans text-sm focus:border-maritime brutal-border outline-none transition-colors"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
                {showVhfSelector && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="bg-ink p-4 brutal-border">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Radio className="h-4 w-4 text-maritime animate-pulse" />
                          <span className="font-mono text-xs text-white uppercase tracking-widest font-bold">SELECT VHF HAIL FREQUENCY</span>
                        </div>
                        {vhfChannel && (
                          <button
                            type="button"
                            onClick={() => setVhfChannel(null)}
                            className="font-mono text-[10px] uppercase tracking-widest text-muted hover:text-white px-2 py-0.5 brutal-border bg-surface transition-colors"
                          >
                            DISENGAGE [OFF]
                          </button>
                        )}
                      </div>
                      <p className="font-sans text-xs text-neutral-400 mb-3">
                        Tag your fleet transmission with an authentic VHF channel. Emergency hails on CH 16 will flash red across fleet dispatch.
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {[
                          { ch: '16', label: 'CH 16', sub: 'DISTRESS / SAFETY', freq: '156.800 MHz', activeStyle: 'border-red-500 bg-red-950/70 text-red-300 ring-1 ring-red-400' },
                          { ch: '09', label: 'CH 09', sub: 'CALLING / DOCK', freq: '156.450 MHz', activeStyle: 'border-amber-400 bg-amber-950/70 text-amber-300 ring-1 ring-amber-300' },
                          { ch: '13', label: 'CH 13', sub: 'BRIDGE-TO-BRIDGE', freq: '156.650 MHz', activeStyle: 'border-cyan-400 bg-cyan-950/70 text-cyan-300 ring-1 ring-cyan-300' },
                          { ch: '72', label: 'CH 72', sub: 'FLEET WORKING', freq: '156.625 MHz', activeStyle: 'border-emerald-400 bg-emerald-950/70 text-emerald-300 ring-1 ring-emerald-300' },
                          { ch: '06', label: 'CH 06', sub: 'INTER-VESSEL', freq: '156.300 MHz', activeStyle: 'border-sky-400 bg-sky-950/70 text-sky-300 ring-1 ring-sky-300' },
                        ].map((item) => {
                          const isSelected = vhfChannel === item.ch;
                          return (
                            <button
                              key={item.ch}
                              type="button"
                              onClick={() => setVhfChannel(isSelected ? null : item.ch)}
                              className={`p-3 brutal-border text-left transition-all ${
                                isSelected 
                                  ? item.activeStyle 
                                  : 'bg-surface hover:bg-surface/80 border-line text-neutral-300 hover:text-white hover:border-maritime/40'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-display text-lg tracking-wide">{item.label}</span>
                                {isSelected && <Check className="h-3.5 w-3.5" />}
                              </div>
                              <div className="font-mono text-[9px] uppercase tracking-wider font-bold mt-1 leading-tight">{item.sub}</div>
                              <div className="font-mono text-[8px] opacity-60 mt-1 font-mono">{item.freq}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className={`${composerActive ? 'flex' : 'hidden'} justify-between items-center brutal-border-t border-maritime/20 pt-2 flex-wrap gap-2`}>
                <div className="flex items-center gap-4 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowImageInput(!showImageInput)}
                    disabled={!user}
                    className={`flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest transition-colors ${showImageInput ? 'text-maritime' : 'text-muted hover:text-white'} disabled:opacity-50`}
                  >
                    <ImageIcon className="h-3 w-3" /> PHOTO
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLinkInput(!showLinkInput)}
                    disabled={!user}
                    className={`flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest transition-colors ${showLinkInput ? 'text-maritime' : 'text-muted hover:text-white'} disabled:opacity-50`}
                  >
                    <LinkIcon className="h-3 w-3" /> LINK
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPriceReport(!isPriceReport)}
                    disabled={!user}
                    className={`flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest transition-colors ${isPriceReport ? 'text-maritime' : 'text-muted hover:text-white'} disabled:opacity-50`}
                  >
                    <DollarSign className="h-3 w-3" /> PRICE REPORT
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowVhfSelector(!showVhfSelector)}
                    disabled={!user}
                    className={`flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                      vhfChannel ? 'text-maritime font-bold' : showVhfSelector ? 'text-white' : 'text-muted hover:text-white'
                    } disabled:opacity-50`}
                  >
                    <Radio className={`h-3 w-3 ${vhfChannel === '16' ? 'text-red-400 animate-pulse' : ''}`} />
                    <span>{vhfChannel ? `VHF CH ${vhfChannel}` : 'VHF CHANNEL'}</span>
                  </button>
                  <div className="text-muted font-mono text-[10px] uppercase tracking-widest ml-4 hidden sm:block">
                    {1000 - newPost.length} CHARS
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={!canSubmit || isSubmitting}
                  className="bg-maritime text-ink px-6 py-2 font-mono text-[10px] uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Send className="h-3 w-3" />
                  {isSubmitting ? 'TRANSMITTING...' : (quotingPost ? 'TRANSMIT QUOTE' : 'BROADCAST')}
                </button>
              </div>
            </form>
          </div>
        </div>

        <Collapsible
          id="loop-briefing"
          title="Dock briefing"
          summary={`${feed.data ? pulse.today : '--'} posts today • ${feed.data ? pulse.prices : '--'} price reports • tide clock • ADF&G announcements`}
          defaultOpen={false}
          className="mb-3"
        >
          <DynamicTideClock />
          <FisheryAnnouncements />
        </Collapsible>

        {role === 'admin' && aggregatorNews.length > 0 && (
          <div className="mb-4 border border-maritime/30 bg-surface p-4">
            <div className="flex items-center gap-3 mb-6">
              <Activity className="text-maritime h-6 w-6" />
              <h3 className="font-display text-2xl uppercase tracking-widest text-white">Content Aggregator</h3>
              <span className="ml-auto font-mono text-[10px] uppercase tracking-widest text-maritime bg-maritime/10 px-3 py-1 brutal-border">Admin Only</span>
            </div>
            <div className="flex flex-col gap-6">
              {aggregatorNews.map((news) => (
                <div key={news.id} className="brutal-border bg-ink p-4 flex flex-col md:flex-row gap-6">
                  {news.imageUrl && (
                    <div className="w-full md:w-48 h-32 flex-shrink-0 border border-white/10">
                      <img src={news.imageUrl} alt="News" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 flex flex-col">
                    <h4 className="font-sans font-bold text-white mb-2">{news.title}</h4>
                    <p className="text-neutral-400 text-sm mb-4 line-clamp-2">{news.summary}</p>
                    <div className="mt-auto flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase text-muted tracking-widest">{news.publisher} • {formatRelativeTime(news.postedAt)}</span>
                      <button 
                        onClick={() => handlePublishNews(news)}
                        disabled={isSubmitting}
                        className="bg-maritime text-ink px-4 py-2 font-mono text-[10px] uppercase tracking-widest hover:bg-white transition-colors brutal-border font-bold disabled:opacity-50"
                      >
                        PUBLISH TO FEED
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Feed */}
        <div id="fleet-dispatch-feed" className="flex flex-col">
          {/* Dispatch Search Bar */}
          <div className="relative mb-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-maritime pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="SEARCH DISPATCHES, SKIPPERS, VESSELS, SPECIES, OR HARBORS..."
              className="w-full bg-surface text-white placeholder-muted font-mono text-xs pl-10 pr-10 py-2 brutal-border outline-none focus:border-maritime transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white font-mono text-xs p-1"
                title="Clear search"
              >
                <XIcon className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Bluesky Custom Algorithm Feeds Tab Bar */}
          <div className="sticky top-[58px] z-20 -mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-1.5 sm:gap-2 mb-3 border-b border-maritime/30 py-2 overflow-x-auto no-scrollbar bg-[#020813]/95 backdrop-blur">
            {[
              { id: 'discover', label: 'DISCOVER' },
              { id: 'fleet', label: 'FLEET DISPATCH' },
              { id: 'prices', label: 'EX-VESSEL PRICES' },
              { id: 'official', label: 'OFFICIAL / NOAA' },
              { id: 'popular', label: 'TOP ACKNOWLEDGED' },
              { id: 'saved', label: `WHEELHOUSE SAVED (${savedPostIds.size})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveFeedTab(tab.id as any);
                  playRadioClick();
                }}
                className={`px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-all whitespace-nowrap brutal-border ${
                  activeFeedTab === tab.id
                    ? 'bg-maritime text-ink font-bold border-maritime'
                    : 'bg-surface text-neutral-400 hover:text-white hover:border-white/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Active Filter & Search Status Banner */}
          {(activeTagFilter || searchQuery) && (
            <div className="mb-3 p-2 bg-surface brutal-border border-maritime/40 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[10px] text-maritime uppercase tracking-widest font-bold flex items-center gap-1">
                  <Tag className="h-3.5 w-3.5" /> ACTIVE FILTER:
                </span>
                {activeTagFilter && (
                  <span className="font-mono text-xs text-white bg-ink px-2.5 py-0.5 brutal-border border-maritime/40 font-bold flex items-center gap-1.5">
                    #{activeTagFilter}
                    <button 
                      onClick={() => setActiveTagFilter(null)} 
                      className="text-muted hover:text-white ml-0.5" 
                      title="Clear tag filter"
                    >
                      <XIcon className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {searchQuery && (
                  <span className="font-mono text-xs text-white bg-ink px-2.5 py-0.5 brutal-border border-maritime/40 flex items-center gap-1.5">
                    QUERY: "{searchQuery}"
                    <button 
                      onClick={() => setSearchQuery('')} 
                      className="text-muted hover:text-white ml-0.5" 
                      title="Clear search query"
                    >
                      <XIcon className="h-3 w-3" />
                    </button>
                  </span>
                )}
                <span className="font-mono text-[10px] text-muted uppercase tracking-widest ml-1">
                  ({filteredFeedPosts.length} {filteredFeedPosts.length === 1 ? 'DISPATCH' : 'DISPATCHES'} FOUND)
                </span>
              </div>
              <button
                onClick={() => { setActiveTagFilter(null); setSearchQuery(''); }}
                className="font-mono text-[10px] uppercase tracking-widest text-maritime hover:text-white bg-ink px-2.5 py-1 brutal-border transition-colors font-bold"
              >
                RESET FILTERS [X]
              </button>
            </div>
          )}

          {focusId && focusedPost && (
            <div className="flex flex-wrap items-center justify-between gap-3 brutal-border bg-maritime/10 px-4 py-3 mb-4">
              <span className="font-mono text-[10px] uppercase tracking-widest text-maritime">SHOWING A SHARED POST</span>
              <button onClick={clearFocus} className="font-mono text-[10px] uppercase tracking-widest text-white hover:text-maritime underline underline-offset-4">
                BACK TO THE FULL FEED
              </button>
            </div>
          )}

          {newSince > 0 && (
            <button
              type="button"
              onClick={() => { setViewedAt(Date.now()); document.getElementById('fleet-dispatch-feed')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
              className="sticky top-[104px] z-20 mb-2 w-full bg-maritime text-ink font-mono text-[10px] uppercase tracking-widest font-bold py-1.5 hover:bg-white transition-colors"
            >
              {newSince} new {newSince === 1 ? 'post' : 'posts'} since you opened this page • jump to the top
            </button>
          )}

          {filteredFeedPosts.length === 0 ? (
            activeFeedTab === 'saved' ? (
              <div className="py-8 text-center brutal-border bg-surface/40 p-6 mb-4">
                <Bookmark className="h-8 w-8 text-maritime/60 mx-auto mb-3" />
                <div className="font-mono text-sm uppercase tracking-widest text-white mb-2">NO SAVED DISPATCHES IN WHEELHOUSE</div>
                <p className="font-sans text-xs text-neutral-400 max-w-md mx-auto mb-4">
                  Bookmark critical dock price reports, regulatory bulletins, or fleet dispatches by clicking "SAVE" on any post. Signed in, they stay on your account and follow you to any device. Signed out, they are kept in this browser only.
                </p>
                <button
                  onClick={() => setActiveFeedTab('discover')}
                  className="bg-maritime text-ink px-4 py-2 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors brutal-border"
                >
                  EXPLORE FLEET FEED
                </button>
              </div>
            ) : (
              <div className="py-8 text-center brutal-border bg-surface/40 p-6 mb-4">
                <Radio className="h-8 w-8 text-maritime/50 mx-auto mb-3" />
                <div className="font-mono text-sm uppercase tracking-widest text-white mb-2">NO BROADCASTS FOUND</div>
                <p className="font-sans text-xs text-neutral-400 max-w-md mx-auto mb-4">
                  {searchQuery || activeTagFilter
                    ? "No fleet broadcasts match your current filter or query. Try resetting your search."
                    : `Be the first to transmit a broadcast, report dock prices, or dispatch news under the ${activeFeedTab.toUpperCase()} feed.`}
                </p>
                <button
                  onClick={() => { setActiveFeedTab('discover'); setActiveTagFilter(null); setSearchQuery(''); }}
                  className="bg-maritime text-ink px-4 py-2 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors brutal-border"
                >
                  RESET FILTERS & VIEW FEED
                </button>
              </div>
            )
          ) : (
            shownPosts.map((post, index) => (
            <motion.div
              key={post.id}
              id={`post-${post.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className={`data-row py-2.5 group ${focusId === post.id ? 'outline outline-2 outline-maritime outline-offset-4 bg-maritime/5' : ''}`}
            >
              {/* Parent Post */}
              <div className="flex gap-3 sm:gap-4 relative">
                <div className="flex flex-col items-center shrink-0">
                  <div className="h-9 w-9 brutal-border bg-surface flex-shrink-0 flex items-center justify-center text-white font-display text-lg z-10 relative overflow-hidden">
                    {post.authorAvatar ? (
                      <img src={post.authorAvatar} alt="avatar" className="w-full h-full object-cover" />
                    ) : (
                      post.authorName?.charAt(0) || '?'
                    )}
                  </div>
                  {((post.replies?.length > 0 || (localReplies[post.id]?.length || 0) > 0) || replyingTo === post.id) && (
                    <div className="w-[2px] bg-maritime/20 flex-1 mt-2"></div>
                  )}
                </div>
                <div className="flex-1 min-w-0 pb-2">
                  {post.isRepost && (
                    <div className="flex items-center gap-2 mb-2 text-maritime font-mono text-[10px] uppercase tracking-widest">
                      <ExternalLink className="h-3 w-3" /> Reposted by {post.repostedBy} (from {post.repostedFrom})
                    </div>
                  )}
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0 mb-0.5">
                    <h4 className="font-display text-lg uppercase text-white group-hover:text-maritime transition-colors break-words leading-tight">{post.authorName}</h4>
                    <span className="hidden sm:inline font-mono text-[10px] text-maritime uppercase tracking-widest">@{post.authorName?.replace(/\s+/g, '').toLowerCase() || 'captain'}</span>
                    <span className="font-mono text-[10px] text-muted uppercase tracking-widest">{post.authorRole}</span>
                    {post.isSample && (
                      <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest font-bold">EXAMPLE</span>
                    )}
                    <div className="flex items-center gap-4 ml-auto">
                      <span className="font-mono text-[10px] text-muted uppercase tracking-widest">
                        {formatRelativeTime(post.postedAt || post.timestamp)}
                      </span>
                      {role === 'admin' && post.status === 'pending' && (
                        <button 
                          onClick={() => handleApprovePost(post.id)}
                          className="text-maritime hover:text-white transition-colors font-mono text-[10px]"
                          title="Approve Post"
                        >
                          [APPROVE]
                        </button>
                      )}
                      {(role === 'admin' || (user && user.uid === post.authorId && !post.isSample && !isExample(post.id))) && (
                        <button 
                          onClick={() => {
                            setEditingPostId(post.id);
                            setEditContent(post.content);
                          }}
                          className="text-muted hover:text-white transition-colors font-mono text-[10px]"
                          title="Edit Post"
                        >
                          [EDIT]
                        </button>
                      )}
                      {(role === 'admin' || (user && user.uid === post.authorId)) && (
                        <button 
                          onClick={() => handleDeletePost(post.id)}
                          className="text-muted hover:text-red-500 transition-colors font-mono text-[10px]"
                          title="Delete Post"
                        >
                          [X]
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {post.vhfChannel && (
                    <div className={`mb-1.5 px-3 py-1 brutal-border flex items-center justify-between font-mono text-[10px] tracking-widest uppercase font-bold ${
                      post.vhfChannel === '16' 
                        ? 'bg-red-950/70 border-red-500 text-red-300 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
                        : post.vhfChannel === '09'
                        ? 'bg-amber-950/60 border-amber-500 text-amber-300'
                        : post.vhfChannel === '13'
                        ? 'bg-cyan-950/60 border-cyan-500 text-cyan-300'
                        : post.vhfChannel === '72'
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
                        : 'bg-sky-950/60 border-sky-500 text-sky-300'
                    }`}>
                      <div className="flex items-center gap-2">
                        <Radio className={`h-3.5 w-3.5 ${post.vhfChannel === '16' ? 'animate-pulse text-red-400' : ''}`} />
                        <span>
                          VHF CH {post.vhfChannel} • {
                            post.vhfChannel === '16' ? 'DISTRESS & SAFETY HAIL' :
                            post.vhfChannel === '09' ? 'COMMERCIAL CALLING & DOCK' :
                            post.vhfChannel === '13' ? 'BRIDGE-TO-BRIDGE NAV' :
                            post.vhfChannel === '72' ? 'FLEET WORKING CHANNEL' :
                            'INTER-VESSEL SAFETY'
                          }
                        </span>
                      </div>
                      <span className="text-[9px] opacity-75 hidden sm:inline tracking-normal font-mono">
                        {post.vhfChannel === '16' ? '156.800 MHz' : post.vhfChannel === '09' ? '156.450 MHz' : post.vhfChannel === '13' ? '156.650 MHz' : post.vhfChannel === '72' ? '156.625 MHz' : '156.300 MHz'}
                      </span>
                    </div>
                  )}

                  {editingPostId === post.id ? (
                    <div className="mb-2">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full bg-ink text-white brutal-border p-3 font-sans outline-none focus:border-maritime"
                        rows={4}
                      />
                      <div className="flex gap-4 mt-2">
                        <button onClick={() => handleEditSubmit(post.id)} className="bg-maritime text-ink px-4 py-2 font-mono text-[10px] uppercase font-bold tracking-widest hover:bg-white transition-colors">SAVE</button>
                        <button onClick={() => setEditingPostId(null)} className="bg-surface text-white px-4 py-2 font-mono text-[10px] uppercase tracking-widest hover:bg-white hover:text-ink transition-colors brutal-border">CANCEL</button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-neutral-300 font-sans text-[15px] leading-snug mb-1.5 whitespace-pre-wrap">
                      {post.content}
                    </p>
                  )}

                  {/* Quoted Post Card Embed (Bluesky Style) */}
                  {post.quotePost && (
                    <div className="mb-2 bg-ink/80 brutal-border p-4 border-l-4 border-l-maritime hover:border-maritime transition-colors">
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="h-5 w-5 bg-surface brutal-border flex items-center justify-center text-maritime text-[10px] font-display">
                          {post.quotePost.authorName?.charAt(0) || 'F'}
                        </div>
                        <span className="font-display text-sm uppercase text-white">{post.quotePost.authorName}</span>
                        <span className="font-mono text-[10px] text-maritime uppercase tracking-widest">@{post.quotePost.authorName?.replace(/\s+/g, '').toLowerCase()}</span>
                        <span className="font-mono text-[10px] text-muted uppercase tracking-widest">{post.quotePost.authorRole}</span>
                        {post.quotePost.postedAt && (
                          <span className="font-mono text-[10px] text-muted ml-auto">
                            {formatRelativeTime(post.quotePost.postedAt)}
                          </span>
                        )}
                      </div>
                      <p className="text-neutral-300 font-sans text-xs line-clamp-3 whitespace-pre-wrap">{post.quotePost.content}</p>
                      {post.quotePost.imageUrl && (
                        <img src={post.quotePost.imageUrl} alt="Quoted media" className="mt-2 max-h-48 w-full object-cover brutal-border" />
                      )}
                    </div>
                  )}

                  {post.imageUrl && (
                    <div className="mb-2 brutal-border bg-ink">
                      <img 
                        src={post.imageUrl} 
                        alt="Post attachment" 
                        className="w-full h-auto max-h-72 object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }} 
                      />
                    </div>
                  )}

                  {(() => {
                    const ytMatch = post.linkUrl ? post.linkUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))((\w|-){11})/) : null;
                    if (ytMatch) {
                      return (
                        <div className="mb-2 brutal-border">
                          <iframe 
                            width="100%" 
                            height="315" 
                            src={`https://www.youtube.com/embed/${ytMatch[1]}`} 
                            title="YouTube video player" 
                            frameBorder="0" 
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                            allowFullScreen
                          ></iframe>
                        </div>
                      );
                    } else if (post.linkUrl && post.linkUrl !== '#') {
                      return (
                        <div className="mb-2">
                          <a 
                            href={post.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 brutal-border bg-surface px-4 py-3 hover:bg-white hover:text-ink transition-colors font-mono text-xs uppercase tracking-widest text-[10px] text-maritime"
                            title="External Link"
                          >
                            <ExternalLink className="h-4 w-4" />
                            <span className="truncate max-w-[200px] sm:max-w-xs">{post.linkUrl.replace(/^https?:\/\//, '')}</span>
                            <span className="text-muted ml-2">(EXTERNAL)</span>
                          </a>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {post.isPriceReport && post.priceData && (
                    <div className="brutal-border bg-ink p-4 mb-2 grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2 border border-maritime/30">
                      <div>
                        <div className="font-mono text-[10px] text-muted uppercase tracking-widest">Species</div>
                        <div className="text-white font-sans text-sm">{post.priceData.species}</div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] text-muted uppercase tracking-widest">Price / lb</div>
                        <div className="text-maritime font-sans text-sm font-bold">{formatPrice(post.priceData.price)}</div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] text-muted uppercase tracking-widest">Market / Buyer</div>
                        <div className="text-white font-sans text-sm">{post.priceData.market}</div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] text-muted uppercase tracking-widest">Location</div>
                        <div className="text-white font-sans text-sm">{post.priceData.location}</div>
                      </div>
                    </div>
                  )}

                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {post.tags.map((tag: string) => {
                        const cleanTag = tag.replace(/^#/, '').toUpperCase();
                        const isSelected = activeTagFilter?.replace(/^#/, '').toUpperCase() === cleanTag;
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleTagClick(cleanTag)}
                            className={`font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 brutal-border transition-colors ${
                              isSelected 
                                ? 'bg-maritime text-ink font-bold border-maritime' 
                                : 'text-maritime bg-ink/80 hover:bg-maritime/20 hover:text-white border-line'
                            }`}
                          >
                            #{tag}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex gap-x-4 sm:gap-x-6 gap-y-1 pt-1 items-center relative flex-wrap">
                    {/* Acknowledge / Like with Heart */}
                    <button 
                      onClick={() => toggleLike(post.id)}
                      className={`font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-1.5 ${
                        likedPosts.has(post.id) ? 'text-rose-400 font-bold' : 'text-muted hover:text-white'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${likedPosts.has(post.id) ? 'fill-rose-400 text-rose-400' : ''}`} />
                      <span className="max-sm:sr-only">{likedPosts.has(post.id) ? 'ACKNOWLEDGED' : 'ACKNOWLEDGE'}</span>
                      <span className="text-white">{isExample(post.id) ? '–' : (post.likes || 0) + (likedPosts.has(post.id) && !post.postedAt ? 1 : 0)}</span>
                    </button>

                    {/* Reply */}
                    <button 
                      onClick={() => {
                        setReplyingTo(replyingTo === post.id ? null : post.id);
                        setReplyText('');
                      }}
                      className="text-muted hover:text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-1.5"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span className="max-sm:sr-only">REPLY</span>
                      <span className="text-white">{isExample(post.id) ? '–' : (post.comments || 0) + (localReplies[post.id]?.length || 0)}</span>
                    </button>

                    {/* Repost & Quote Popover Menu */}
                    <div className="relative">
                      <button 
                        onClick={() => setRepostMenuOpenId(repostMenuOpenId === post.id ? null : post.id)}
                        className="text-muted hover:text-maritime font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-1.5"
                        title="Repost or Quote Broadcast"
                      >
                        <Repeat className="h-3.5 w-3.5" />
                        <span className="max-sm:sr-only">REPOST</span>
                      </button>
                      {repostMenuOpenId === post.id && (
                        <div className="absolute left-0 bottom-full mb-2 bg-ink brutal-border p-2 z-30 flex flex-col gap-1 min-w-[170px] shadow-2xl">
                          <button
                            type="button"
                            onClick={() => handleDirectRepost(post)}
                            className="text-left px-3 py-1.5 font-mono text-[10px] text-white hover:bg-maritime hover:text-ink uppercase tracking-widest transition-colors flex items-center gap-2"
                          >
                            <Repeat className="h-3 w-3" /> REPOST DIRECTLY
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartQuote(post)}
                            className="text-left px-3 py-1.5 font-mono text-[10px] text-white hover:bg-maritime hover:text-ink uppercase tracking-widest transition-colors flex items-center gap-2"
                          >
                            <Quote className="h-3 w-3" /> QUOTE BROADCAST
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Share Button */}
                    <button 
                      onClick={() => handleShare(post.id)}
                      className="text-muted hover:text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-1.5"
                      title="Copy broadcast link"
                    >
                      {copiedPostId === post.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-maritime" />
                          <span className="text-maritime font-bold">COPIED!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" />
                          <span className="max-sm:sr-only">SHARE</span>
                        </>
                      )}
                    </button>

                    {/* Report to the admins (not on your own posts or the built-in examples) */}
                    {user && post.authorId !== user.id && !isExample(post.id) && !post.isSample && (
                      <button
                        onClick={() => handleReport(post)}
                        className="text-muted hover:text-red-400 font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-1.5"
                        title="Report this post to the admins"
                      >
                        <Flag className="h-3.5 w-3.5" />
                        <span>REPORT</span>
                      </button>
                    )}

                    {/* Wheelhouse Bookmark / Save */}
                    <button 
                      onClick={() => toggleSavePost(post.id)}
                      className={`font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-1.5 ${
                        savedPostIds.has(post.id) ? 'text-maritime font-bold' : 'text-muted hover:text-white'
                      }`}
                      title={savedPostIds.has(post.id) ? "Remove from Wheelhouse Bookmarks" : "Save dispatch to Wheelhouse"}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${savedPostIds.has(post.id) ? 'fill-maritime text-maritime' : ''}`} />
                      <span className="max-sm:sr-only">{savedPostIds.has(post.id) ? 'SAVED' : 'SAVE'}</span>
                    </button>

                    {post.harborId && (
                      <Link 
                        to={`/map?harbor=${post.harborId}`}
                        className="text-maritime hover:text-white font-mono text-[10px] uppercase tracking-widest transition-colors flex items-center gap-1.5 ml-auto"
                      >
                        <MapPin className="h-3 w-3" />
                        <span>VIEW HARBOR</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Replies */}
              {(() => {
                const allReplies = [...(post.replies || []), ...(localReplies[post.id] || [])];
                if (allReplies.length === 0) return null;
                return (
                  <div className="flex flex-col">
                  {allReplies.map((reply: any, idx: number) => (
                    <div key={reply.id} className="flex gap-6 relative mt-2">
                      <div className="flex flex-col items-center shrink-0">
                        <div className="h-10 w-10 brutal-border bg-surface flex-shrink-0 flex items-center justify-center text-white font-display text-lg z-10 relative ml-1 overflow-hidden">
                          {reply.authorAvatar ? (
                            <img src={reply.authorAvatar} alt="avatar" className="w-full h-full object-cover" />
                          ) : (
                            reply.authorName?.charAt(0) || '?'
                          )}
                        </div>
                        {(idx !== allReplies.length - 1 || replyingTo === post.id) && (
                          <div className="w-[2px] bg-maritime/20 flex-1 mt-2"></div>
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex items-baseline gap-3 mb-1">
                          <h5 className="font-display text-sm uppercase text-white group-hover:text-maritime transition-colors">{reply.authorName}</h5>
                          <span className="font-mono text-[10px] text-maritime uppercase tracking-widest">@{reply.authorName?.replace(/\s+/g, '').toLowerCase() || 'captain'}</span>
                          <span className="font-mono text-[10px] text-muted uppercase tracking-widest">{reply.authorRole}</span>
                          <span className="font-mono text-[10px] text-muted uppercase tracking-widest ml-auto">
                            {formatRelativeTime(reply.timestamp)}
                          </span>
                        </div>
                        <p className="text-neutral-300 font-sans text-sm leading-relaxed whitespace-pre-wrap">
                          {reply.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                );
              })()}

              {/* Reply Input */}
              <AnimatePresence>
                {replyingTo === post.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex gap-6 relative mt-2">
                      <div className="flex flex-col items-center shrink-0">
                        <div className="h-10 w-10 brutal-border bg-ink flex-shrink-0 flex items-center justify-center text-white font-display text-lg z-10 relative ml-1 overflow-hidden">
                          {user?.photoURL ? (
                            <img src={user.photoURL} alt="avatar" className="w-full h-full object-cover" />
                          ) : (
                            user?.displayName?.charAt(0) || '?'
                          )}
                        </div>
                      </div>
                      <div className="flex-1 pb-4 pt-1">
                        <div className="flex gap-4">
                          <input 
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="TYPE YOUR REPLY..."
                            onKeyDown={(e) => { if (e.key === 'Enter' && replyText.trim() && user && !isSubmitting) { e.preventDefault(); handleReplySubmit(post.id); } }}
                            className="flex-1 bg-ink brutal-border p-3 text-white font-mono text-xs outline-none focus:border-maritime transition-colors"
                          />
                          <button 
                            onClick={() => handleReplySubmit(post.id)}
                            disabled={!replyText.trim() || !user || isSubmitting}
                            className="bg-maritime text-ink px-6 font-mono text-xs uppercase tracking-widest font-bold disabled:opacity-50 hover:bg-white transition-colors"
                          >
                            SEND
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )))}
          {filteredFeedPosts.length > shownPosts.length && (
            <button
              type="button"
              onClick={() => setVisibleCount((n) => n + 20)}
              className="w-full my-3 py-2.5 brutal-border bg-surface hover:bg-white hover:text-ink text-white font-mono text-[10px] uppercase tracking-widest font-bold transition-colors"
            >
              Show {Math.min(20, filteredFeedPosts.length - shownPosts.length)} more of {filteredFeedPosts.length - shownPosts.length} older
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
