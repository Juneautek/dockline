import { StatTile, StatGrid, Collapsible, wideScreen } from '../components/dashboard';
import { useState,useMemo,useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,Loader2,Calendar,FileText,Anchor,Clock,Info,Map,
  Printer,LayoutGrid,Table as TableIcon,Radio,
  ShieldAlert,ExternalLink,X,Filter,Download,Compass,Layers,PhoneCall,Bell,
  UserCheck,AlertTriangle,ChevronRight,Award,CheckCircle
} from 'lucide-react';
import { preloadedRegulations,RegulationData,harbors,totalFisheries } from '../data';
import { useAuth } from '../AuthContext';
import { playSonarPing,playRadioClick } from '../utils/audio';
import { api } from '../lib/api';
import { toast } from '../lib/toast';
import { friendlyError } from '../lib/errors';
import { requestSignIn } from '../lib/session';

const STATE_NAME_TO_CODE: Record<string, string> = {
  'Alaska': 'AK',
  'Washington': 'WA',
  'Oregon': 'OR',
  'California': 'CA',
  'Hawaii': 'HI',
  'Maine': 'ME',
  'New Hampshire': 'NH',
  'Massachusetts': 'MA',
  'Rhode Island': 'RI',
  'Connecticut': 'CT',
  'New York': 'NY',
  'New Jersey': 'NJ',
  'Delaware': 'DE',
  'Maryland': 'MD',
  'Virginia': 'VA',
  'North Carolina': 'NC',
  'South Carolina': 'SC',
  'Georgia': 'GA',
  'Florida': 'FL',
  'Alabama': 'AL',
  'Mississippi': 'MS',
  'Louisiana': 'LA',
  'Texas': 'TX',
};

const REGIONAL_GROUPS: Record<string, string[]> = {
  'ALL': [
    'Alaska', 'Washington', 'Oregon', 'California', 'Hawaii',
    'Texas', 'Louisiana', 'Mississippi', 'Alabama', 'Florida',
    'Georgia', 'South Carolina', 'North Carolina', 'Virginia',
    'Maryland', 'Delaware', 'New Jersey', 'New York',
    'Connecticut', 'Rhode Island', 'Massachusetts', 'New Hampshire', 'Maine'
  ],
  'PACIFIC & ALASKA': ['Alaska', 'Washington', 'Oregon', 'California', 'Hawaii'],
  'GULF OF MEXICO': ['Texas', 'Louisiana', 'Mississippi', 'Alabama', 'Florida'],
  'NEW ENGLAND': ['Maine', 'New Hampshire', 'Massachusetts', 'Rhode Island', 'Connecticut'],
  'MID-ATLANTIC': ['New York', 'New Jersey', 'Delaware', 'Maryland', 'Virginia'],
  'SOUTH ATLANTIC': ['North Carolina', 'South Carolina', 'Georgia', 'Florida'],
  'ATLANTIC COAST': [
    'Maine', 'New Hampshire', 'Massachusetts', 'Rhode Island', 'Connecticut',
    'New York', 'New Jersey', 'Delaware', 'Maryland', 'Virginia',
    'North Carolina', 'South Carolina', 'Georgia'
  ]
};

const MONTH_LABELS = [
  { num: 1, short: 'JAN', name: 'January' },
  { num: 2, short: 'FEB', name: 'February' },
  { num: 3, short: 'MAR', name: 'March' },
  { num: 4, short: 'APR', name: 'April' },
  { num: 5, short: 'MAY', name: 'May' },
  { num: 6, short: 'JUN', name: 'June' },
  { num: 7, short: 'JUL', name: 'July' },
  { num: 8, short: 'AUG', name: 'August' },
  { num: 9, short: 'SEP', name: 'September' },
  { num: 10, short: 'OCT', name: 'October' },
  { num: 11, short: 'NOV', name: 'November' },
  { num: 12, short: 'DEC', name: 'December' }
];

function getReportingTags(reporting?: string): string[] {
  if (!reporting) return [];
  const tags: string[] = [];
  const text = reporting.toLowerCase();
  if (text.includes('elandings') || text.includes('sealandings')) tags.push('eLandings');
  if (text.includes('safis') || text.includes('etrips')) tags.push('SAFIS / eTRIPS');
  if (text.includes('watix')) tags.push('WaTix');
  if (text.includes('e-tix') || text.includes('e-tickets') || text.includes('etix')) tags.push('PSMFC e-Tix');
  if (text.includes('trip ticket')) tags.push('Trip Ticket');
  if (text.includes('vesl') || text.includes('leeds')) tags.push('VESL / LEEDS');
  if (text.includes('facts')) tags.push('MD FACTS');
  if (text.includes('vms')) tags.push('24/7 VMS');
  if (text.includes('celb') || text.includes('logbook') || text.includes('evtr')) tags.push('eLogbook / eVTR');
  if (text.includes('pnol') || text.includes('prior notice')) tags.push('PNOL Notice');
  if (tags.length === 0 && text.includes('report')) tags.push('State Reporting');
  return tags;
}

export default function Regulations() {
  const { user } = useAuth();
  // Fisheries this person is watching for a season reminder, as "State|Fishery".
  const [watched, setWatched] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!user) { setWatched(new Set()); return; }
    api.get<{ watches: { state: string; species: string }[] }>('/api/reminders')
      .then((d) => setWatched(new Set(d.watches.map((w) => `${w.state}|${w.species}`))))
      .catch(() => {});
  }, [user?.id]);
  const [selectedCoast, setSelectedCoast] = useState<string>('ALL');
  const [seasonState, setSeasonState] = useState('Alaska');
  const [regulationData, setRegulationData] = useState<RegulationData | null>(preloadedRegulations['Alaska'] || null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [speciesSearch, setSpeciesSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'QUOTA' | 'SEASONAL' | 'RESTRICTED'>('ALL');
  const [gearFilter, setGearFilter] = useState<'ALL' | 'POTS' | 'NETS' | 'HOOK' | 'TRAWL' | 'DIVE'>('ALL');
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<number | null>(null);
  const [onlyActiveNow, setOnlyActiveNow] = useState(false);
  const [onlyPeakNow, setOnlyPeakNow] = useState(false);
  const [viewMode, setViewMode] = useState<'timeline' | 'cards' | 'table'>('timeline');
  
  // Wheelhouse modals
  const [showCouncilModal, setShowCouncilModal] = useState(false);
  const [showGaugeModal, setShowGaugeModal] = useState(false);
  const [showCrewModal, setShowCrewModal] = useState(false);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCouncilModal(false);
        setShowGaugeModal(false);
        setShowCrewModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Dynamic Current Month
  const currentMonthNum = new Date().getMonth() + 1; // 1-12
  const crewKindStyle = (kind: string) =>
    kind.includes('Covers Crew') ? 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10' :
    kind.includes('Both') ? 'text-yellow-400 border-yellow-500/40 bg-yellow-500/10' :
    kind.includes('Varies') ? 'text-neutral-300 border-neutral-500/40 bg-neutral-500/10' :
    'text-green-400 border-green-500/40 bg-green-500/10';
  const crewStatesBy = (kinds: string[]) =>
    Object.entries(preloadedRegulations).filter(([, r]) => r.crewLicensing && kinds.includes(r.crewLicensing.licenseType)).map(([st]) => st).join(', ') || 'None';
  // The stored status words are just labels. What we can honestly say is where the typical season falls against today's date.
  // Entries that were checked against the agency's rules (they carry a `source`) talk about season dates; the rest only about the typical pattern.
  const typicalStatus = (f: { status: string; activeMonths?: number[]; source?: unknown }) => {
    const s = f.status.toLowerCase();
    const checked = !!f.source;
    if (s.includes('closed') || s.includes('restricted')) return { label: 'Closed / restricted - verify', cls: 'text-red-400 border-red-500 bg-red-500/10' };
    if (checked && !f.activeMonths?.length) return { label: 'Dates set by announcement', cls: 'text-neutral-300 border-neutral-500 bg-neutral-500/10' };
    return (f.activeMonths ?? []).includes(currentMonthNum)
      ? { label: checked ? 'Inside season dates' : 'Typically open now', cls: 'text-green-400 border-green-500 bg-green-500/10' }
      : { label: checked ? 'Outside season dates' : 'Typically off season', cls: 'text-yellow-400 border-yellow-500 bg-yellow-500/10' };
  };
  const sourceLine = (f: { source?: { label: string; url: string }; checkedOn?: string }) =>
    f.source ? (
      <span className="block font-mono text-[9px] uppercase tracking-widest text-muted mt-1">
        Checked {f.checkedOn} • <a href={f.source.url} target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2 hover:text-white normal-case tracking-normal">{f.source.label}</a>
      </span>
    ) : (
      <span className="block font-mono text-[9px] uppercase tracking-widest text-amber-300/80 mt-1">Unverified</span>
    );
  const currentMonthName = MONTH_LABELS.find(m => m.num === currentMonthNum)?.name || 'September';

  // The state this data belongs to, by its exact name (what a watch is stored under).
  const dataState = regulationData ? Object.keys(preloadedRegulations).find((k) => preloadedRegulations[k] === regulationData) ?? '' : '';
  const toggleWatch = async (species: string, hasMonths: boolean) => {
    if (!user) { requestSignIn(); return; }
    const key = `${dataState}|${species}`;
    const on = watched.has(key);
    try {
      if (on) await api.del(`/api/watches?state=${encodeURIComponent(dataState)}&species=${encodeURIComponent(species)}`);
      else await api.put('/api/watches', { state: dataState, species });
      setWatched((prev) => { const next = new Set(prev); if (on) next.delete(key); else next.add(key); return next; });
      toast(on ? 'No longer watching this season.' : hasMonths
        ? 'Watching. You will get an email about two weeks before the season opens, and it shows in your Hub under Reminders.'
        : 'Watching. This season has no fixed months on file, so your Reminders will link to the agency instead of counting down.');
    } catch (e) { toast(`Couldn't update that. ${friendlyError(e)}`, 'error'); }
  };
  const watchButton = (f: { species: string; activeMonths?: number[] }) => {
    if (!dataState) return null;
    const on = watched.has(`${dataState}|${f.species}`);
    return (
      <button
        type="button"
        onClick={() => toggleWatch(f.species, !!f.activeMonths?.length)}
        aria-pressed={on}
        title={on ? 'Stop watching this season' : 'Remind me when this season opens'}
        className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 border font-mono text-[9px] uppercase tracking-widest transition-colors ${on ? 'border-maritime bg-maritime text-ink font-bold' : 'border-line text-muted hover:text-white hover:border-white/50'}`}
      >
        <Bell className="h-3 w-3" /> {on ? 'Watching' : 'Watch season'}
      </button>
    );
  };

  // Load a preloaded state instantly
  const loadPreloadedRegion = (region: string) => {
    playRadioClick();
    setSeasonState(region);
    setSpeciesSearch('');
    setStatusFilter('ALL');
    setGearFilter('ALL');
    setSelectedMonthFilter(null);
    setOnlyActiveNow(false);
    setOnlyPeakNow(false);
    setErrorMsg(null);
    if (preloadedRegulations[region]) {
      setRegulationData(preloadedRegulations[region]);
    }
  };

  const generateCalendar = async (e?: React.FormEvent, targetRegion?: string) => {
    if (e) e.preventDefault();
    
    const queryRegion = targetRegion || seasonState;
    if (targetRegion) setSeasonState(targetRegion);
    
    setIsLoading(true);
    setErrorMsg(null);

    // The reference data ships with the app, so this works offline and never waits on a server.
    const regionId = queryRegion.toLowerCase().trim();
    const matchedRegion = Object.keys(preloadedRegulations).find((key) => key.toLowerCase() === regionId);
    if (matchedRegion) {
      setRegulationData(preloadedRegulations[matchedRegion]);
    } else {
      setErrorMsg(`Fishery information is unavailable for "${queryRegion}". Try selecting one of the 23 coastal states below.`);
    }
    setIsLoading(false);
  };

  // Filtered fisheries for active state
  const filteredFisheries = useMemo(() => {
    if (!regulationData || !regulationData.fisheries) return [];
    return regulationData.fisheries.filter(fishery => {
      const term = speciesSearch.trim().toLowerCase();
      const matchesSearch = !term || 
        fishery.species.toLowerCase().includes(term) ||
        (fishery.gearType && fishery.gearType.toLowerCase().includes(term)) ||
        fishery.description.toLowerCase().includes(term) ||
        (fishery.limitations && fishery.limitations.toLowerCase().includes(term)) ||
        (fishery.regulatoryBody && fishery.regulatoryBody.toLowerCase().includes(term));

      const statusLower = fishery.status.toLowerCase();
      const matchesStatus = statusFilter === 'ALL' ||
        (statusFilter === 'OPEN' && statusLower.includes('open') && !statusLower.includes('seasonally')) ||
        (statusFilter === 'QUOTA' && (statusLower.includes('quota') || statusLower.includes('acl'))) ||
        (statusFilter === 'SEASONAL' && (statusLower.includes('season') || statusLower.includes('upcoming'))) ||
        (statusFilter === 'RESTRICTED' && (statusLower.includes('restricted') || statusLower.includes('closed') || statusLower.includes('delay')));

      // Month filters
      const activeMonths = fishery.activeMonths || [];
      const peakMonths = fishery.peakMonths || [];
      
      let matchesMonth = true;
      if (onlyPeakNow) {
        matchesMonth = peakMonths.includes(currentMonthNum);
      } else if (onlyActiveNow) {
        matchesMonth = activeMonths.includes(currentMonthNum);
      } else if (selectedMonthFilter !== null) {
        matchesMonth = activeMonths.includes(selectedMonthFilter);
      }

      // Gear filter
      let matchesGear = true;
      if (gearFilter !== 'ALL') {
        const g = ((fishery.gearType || '') + ' ' + (fishery.description || '')).toLowerCase();
        if (gearFilter === 'POTS') matchesGear = g.includes('pot') || g.includes('trap');
        else if (gearFilter === 'NETS') matchesGear = g.includes('net') || g.includes('seine') || g.includes('gillnet');
        else if (gearFilter === 'HOOK') matchesGear = g.includes('hook') || g.includes('line') || g.includes('troll') || g.includes('longline') || g.includes('jig') || g.includes('dropline') || g.includes('bandit') || g.includes('trotline');
        else if (gearFilter === 'TRAWL') matchesGear = g.includes('trawl') || g.includes('dredge') || g.includes('drag');
        else if (gearFilter === 'DIVE') matchesGear = g.includes('dive') || g.includes('hookah') || g.includes('hand') || g.includes('gig') || g.includes('rake') || g.includes('tong') || g.includes('shovel') || g.includes('pump');
      }

      return matchesSearch && matchesStatus && matchesMonth && matchesGear;
    });
  }, [regulationData, speciesSearch, statusFilter, gearFilter, selectedMonthFilter, onlyActiveNow, onlyPeakNow, currentMonthNum]);

  // States list filtered by selected coast
  const availableStates = useMemo(() => {
    const group = REGIONAL_GROUPS[selectedCoast] || REGIONAL_GROUPS['ALL'];
    return group.filter(state => preloadedRegulations[state]);
  }, [selectedCoast]);

  // Working commercial harbors in the currently selected state
  const stateCode = STATE_NAME_TO_CODE[seasonState] || '';
  const stateHarbors = useMemo(() => {
    if (!stateCode) return [];
    return harbors.filter(h => h.state === stateCode);
  }, [stateCode]);

  // Wheelhouse CSV Export
  const exportToCsv = () => {
    if (!regulationData || !regulationData.fisheries || regulationData.fisheries.length === 0) return;
    
    const headers = ['State', 'Department', 'Species', 'Regulatory Body', 'Status', 'Season Window', 'Active Months', 'Peak Months', 'Authorized Gear', 'Commercial Limitations', 'Compliance Reporting'];
    const escapeCsv = (str?: string) => {
      if (!str) return '""';
      return `"${str.replace(/"/g, '""').replace(/\n/g, ' ')}"`;
    };
    
    const rows = regulationData.fisheries.map(f => [
      escapeCsv(seasonState),
      escapeCsv(regulationData.department.name),
      escapeCsv(f.species),
      escapeCsv(f.regulatoryBody),
      escapeCsv(f.status),
      escapeCsv(f.season),
      escapeCsv((f.activeMonths || []).join(',')),
      escapeCsv((f.peakMonths || []).join(',')),
      escapeCsv(f.gearType || 'Various'),
      escapeCsv(f.limitations || f.description),
      escapeCsv(f.reportingRequirements || 'N/A')
    ].join(','));
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${seasonState.toLowerCase().replace(/\s+/g, '_')}_commercial_regulations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    playSonarPing();
  };

  const crew = regulationData?.crewLicensing;

  // Counts for the snapshot strip, using the same wording rules as the calendar below.
  const snapshot = useMemo(() => {
    const list = regulationData?.fisheries ?? [];
    const labels = list.map(f => typicalStatus(f).label);
    return {
      total: list.length,
      sourced: list.filter(f => f.source).length,
      inSeason: labels.filter(l => l.startsWith('Inside season') || l.startsWith('Typically open')).length,
      byNotice: labels.filter(l => l.startsWith('Dates set by')).length,
    };
  }, [regulationData, currentMonthNum]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-8 w-full">
      {/* Header */}
      <div className="mb-5 brutal-border-b pb-4">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2 font-mono text-xs text-maritime uppercase tracking-widest font-bold">
              <Radio className="h-3.5 w-3.5 text-maritime animate-pulse" /> 23-STATE COMMERCIAL DIRECTORY • {totalFisheries} FISHERIES, EACH WITH ITS SOURCE
            </div>
            <h1 className="text-4xl md:text-5xl font-display uppercase text-white tracking-tight leading-none">
              REGULATIONS & SEASONS
            </h1>
            <p className="mt-3 max-w-2xl border-l-2 border-amber-400/60 pl-3 text-amber-200/90 font-mono text-[10px] uppercase tracking-widest leading-relaxed">
              Reference guide only. Seasons, quotas and gear rules change by emergency order and are not legal advice.
              Confirm with the managing agency (linked on each state) before you fish.
            </p>
          </div>

          {/* Wheelhouse Quick Tools */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 [&>button]:justify-center [&>button]:px-2 [&>button]:text-[10px] sm:[&>button]:text-xs">
            <button
              type="button"
              onClick={() => {
                playSonarPing();
                setShowCrewModal(true);
              }}
              className="bg-surface hover:bg-white hover:text-ink text-white px-3.5 py-2 font-mono text-xs uppercase tracking-widest transition-colors brutal-border flex items-center gap-2"
              title="Compare deckhand and crew licensing rules across all 23 coastal states"
            >
              <UserCheck className="h-3.5 w-3.5 text-green-400" />
              <span>CREW LICENSES (23 STATES)</span>
            </button>

            <button
              type="button"
              onClick={exportToCsv}
              disabled={!regulationData || !regulationData.fisheries}
              className="bg-surface hover:bg-white hover:text-ink text-white px-3.5 py-2 font-mono text-xs uppercase tracking-widest transition-colors brutal-border flex items-center gap-2 disabled:opacity-40"
              title="Download state regulations as CSV for offline wheelhouse spreadsheets"
            >
              <Download className="h-3.5 w-3.5 text-maritime" />
              <span>EXPORT CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playRadioClick();
                window.print();
              }}
              className="bg-surface hover:bg-white hover:text-ink text-white px-3.5 py-2 font-mono text-xs uppercase tracking-widest transition-colors brutal-border flex items-center gap-2"
              title="Print Wheelhouse Guide"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>PRINT GUIDE</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSonarPing();
                setShowCouncilModal(true);
              }}
              className="bg-surface hover:bg-white hover:text-ink text-white px-3.5 py-2 font-mono text-xs uppercase tracking-widest transition-colors brutal-border flex items-center gap-2"
              title="View Federal EEZ Boundaries and Regional Fishery Management Councils"
            >
              <Compass className="h-3.5 w-3.5 text-cyan-400" />
              <span>FEDERAL EEZ & COUNCILS</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSonarPing();
                setShowGaugeModal(true);
              }}
              className="bg-surface hover:bg-white hover:text-ink text-white px-3.5 py-2 font-mono text-xs uppercase tracking-widest transition-colors brutal-border flex items-center gap-2"
              title="Standard commercial minimum gauges, mesh sizes, and escape vents"
            >
              <Layers className="h-3.5 w-3.5 text-yellow-400" />
              <span>GEAR & GAUGES</span>
            </button>
          </div>
        </div>
      </div>

      <div className="brutal-border p-4 sm:p-5 bg-surface space-y-5">
        {/* Search and Regional Selector */}
        <div className="space-y-3">
          <form onSubmit={generateCalendar} className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" />
              <input 
                type="text" 
                placeholder="Search state, port, or fishery (e.g., Bristol Bay, Cape May, Montauk, Gulf Shrimp, Dungeness, Lobster)..."
                className="w-full bg-ink brutal-border pl-12 pr-4 py-2.5 text-white font-mono text-xs uppercase tracking-widest outline-none focus:border-maritime transition-colors"
                value={seasonState}
                onChange={e => setSeasonState(e.target.value)}
              />
            </div>
            <button 
              type="submit"
              disabled={isLoading}
              className="bg-maritime text-ink px-6 py-2.5 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white disabled:opacity-50 whitespace-nowrap flex items-center justify-center gap-2 min-w-[200px]"
            >
              {isLoading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> LOADING...</>
              ) : (
                <><Search className="h-4 w-4" /> SEARCH</>
              )}
            </button>
          </form>

          {/* Coastal Region Filter Tabs */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-maritime/20 pb-2">
              <span className="text-muted font-mono text-[10px] uppercase tracking-widest shrink-0 flex items-center gap-1 mr-1">
                <Map className="h-3 w-3" /> COASTAL REGION:
              </span>
              {Object.keys(REGIONAL_GROUPS).map(coast => (
                <button
                  key={coast}
                  type="button"
                  onClick={() => setSelectedCoast(coast)}
                  className={`px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-all whitespace-nowrap brutal-border ${
                    selectedCoast === coast
                      ? 'bg-maritime text-ink font-bold border-maritime'
                      : 'bg-ink text-neutral-400 hover:text-white hover:border-white/40'
                  }`}
                >
                  {coast} ({REGIONAL_GROUPS[coast].length})
                </button>
              ))}
            </div>

            {/* Quick State Pills */}
            <div className="flex flex-nowrap sm:flex-wrap gap-1 pt-0.5 overflow-x-auto no-scrollbar">
              {availableStates.map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => loadPreloadedRegion(region)}
                  className={`font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 transition-all border whitespace-nowrap shrink-0 ${
                    seasonState.toLowerCase() === region.toLowerCase()
                      ? 'border-maritime text-maritime bg-maritime/15 font-bold shadow-sm' 
                      : 'border-line bg-ink text-neutral-300 hover:border-white hover:text-white'
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-900/40 brutal-border border-red-500 p-6 text-white font-mono text-xs uppercase tracking-widest leading-relaxed flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {regulationData && (
          <div className="space-y-4">
            {/* Snapshot of the selected state */}
            <StatGrid cols={5}>
              <StatTile label="Fisheries" value={snapshot.total} sub={`${snapshot.sourced} with a source`} />
              <StatTile label="In season now" value={snapshot.inSeason} sub={currentMonthName} tone={snapshot.inSeason > 0 ? 'good' : 'default'} />
              <StatTile label="Dates by notice" value={snapshot.byNotice} sub="set by announcement" tone={snapshot.byNotice > 0 ? 'warn' : 'default'} />
              <StatTile label="Crew license" value={crew ? (crew.required === true ? 'Required' : crew.required === false ? 'Not usually' : 'Ask') : '--'} sub={crew?.licenseType ?? ''} />
              <StatTile label="Harbors" value={stateHarbors.length} sub="on the map" to={stateHarbors[0] ? `/map?harbor=${stateHarbors[0].id}` : undefined} />
            </StatGrid>

            {/* Department & Crew Intelligence Grid (folds on a phone) */}
            <Collapsible id="regs-agency" title="Agency and crew licensing" summary={`${regulationData.department.name}`} defaultOpen={wideScreen()}>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:items-start">
              {/* Department Header Card (8 cols) */}
              <div className="bg-ink brutal-border p-4 xl:col-span-7 flex flex-col justify-between">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-line">
                    <div>
                      <div className="flex flex-wrap items-center gap-3 mb-2">
                        <h3 className="text-xl sm:text-2xl font-display uppercase text-white tracking-wide leading-tight">
                          {regulationData.department.name}
                        </h3>
                        {regulationData.lastUpdated && (
                          <span className="text-[10px] font-mono uppercase tracking-widest text-maritime bg-maritime/10 border border-maritime/40 px-2.5 py-0.5 rounded-full">
                            UPDATED: {new Date(regulationData.lastUpdated).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-4 pt-1">
                        <a 
                          href={regulationData.department.websiteUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-maritime hover:text-white font-mono text-xs uppercase tracking-widest transition-colors flex items-center gap-1.5"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> OFFICIAL DIVISION SITE
                        </a>
                        <a 
                          href={regulationData.department.licensingUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-maritime hover:text-white font-mono text-xs uppercase tracking-widest transition-colors flex items-center gap-1.5"
                        >
                          <FileText className="h-3.5 w-3.5" /> LICENSING & PERMITS
                        </a>
                      </div>
                    </div>

                    <div className="bg-surface p-4 brutal-border shrink-0">
                      <span className="block text-muted font-mono text-[10px] uppercase tracking-widest mb-1">DIRECT CONTACT LINE</span>
                      <span className="text-white font-mono text-sm font-bold">{regulationData.department.contactInfo}</span>
                    </div>
                  </div>

                  {regulationData.department.importantNotices && regulationData.department.importantNotices.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <ShieldAlert className="h-4 w-4 text-maritime" />
                        <h4 className="text-maritime font-mono text-xs uppercase tracking-widest font-bold">
                          IN-SEASON EMERGENCY RULES & COMPLIANCE MANDATES
                        </h4>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {regulationData.department.importantNotices.map((notice, i) => (
                          <div key={i} className="bg-surface/60 brutal-border px-3 py-2 flex gap-3 items-start">
                            <span className="text-maritime font-mono text-xs font-bold shrink-0">[{i + 1}]</span>
                            <p className="text-neutral-300 font-sans text-xs leading-relaxed">{notice}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Working Harbors & Offload Docks in State */}
                  {stateHarbors.length > 0 && (
                    <div className="pt-3 mt-3 border-t border-line">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <Anchor className="h-4 w-4 text-maritime" />
                          <h4 className="text-white font-mono text-xs uppercase tracking-widest font-bold">
                            COMMERCIAL HARBORS & WORKING DOCKS ({stateHarbors.length})
                          </h4>
                        </div>
                        <Link
                          to={`/map?harbor=${stateHarbors[0].id}`}
                          onClick={() => playRadioClick()}
                          className="text-maritime hover:text-white font-mono text-[11px] uppercase tracking-wider flex items-center gap-1 transition-colors group"
                        >
                          <span className="underline underline-offset-4">VIEW ON MARITIME MAP</span>
                          <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </div>

                      <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto sm:overflow-visible pb-1 no-scrollbar">
                        {stateHarbors.map((harbor) => (
                          <Link
                            key={harbor.id}
                            to={`/map?harbor=${harbor.id}`}
                            onClick={() => playRadioClick()}
                            className="bg-surface hover:bg-maritime text-neutral-300 hover:text-ink brutal-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors shrink-0 flex items-center gap-2 group"
                            title={`Inspect ${harbor.name} docks, aerial recon, and fleet facilities`}
                          >
                            <span className="font-bold text-white group-hover:text-ink">{harbor.name}</span>
                            <span className="text-neutral-500 group-hover:text-ink/60">•</span>
                            <span className="text-neutral-400 group-hover:text-ink/80">{harbor.primaryCatch[0]}</span>
                            <ChevronRight className="h-3 w-3 text-neutral-500 group-hover:text-ink transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Commercial Crew Licensing Card (5 cols) */}
              {crew && (
                <div className="bg-ink brutal-border p-4 xl:col-span-5 flex flex-col justify-between gap-3 border-green-500/30">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-3 pb-2 border-b border-line">
                      <div className="flex items-center gap-2 text-green-400 font-mono text-xs uppercase tracking-widest font-bold">
                        <UserCheck className="h-4 w-4" /> COMMERCIAL CREW LICENSING
                      </div>
                      <span className={`px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-widest border font-bold ${
                        crewKindStyle(crew.licenseType)
                      }`}>
                        {crew.licenseType}
                      </span>
                    </div>

                    <h4 className="text-lg font-display uppercase text-white tracking-wide mb-2 leading-tight">
                      {crew.licenseName}
                    </h4>

                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="bg-surface p-2 brutal-border text-center">
                        <span className="block text-muted font-mono text-[9px] uppercase tracking-wider">DECKHAND NEEDS OWN LICENSE</span>
                        <span className={`font-mono text-xs font-bold ${crew.required === true ? 'text-white' : crew.required === false ? 'text-cyan-400' : 'text-yellow-400'}`}>
                          {crew.required === true ? 'YES' : crew.required === false ? 'NOT USUALLY' : 'UNCLEAR - ASK'}
                        </span>
                      </div>
                      <div className="bg-surface p-2.5 brutal-border text-center">
                        <span className="block text-muted font-mono text-[9px] uppercase tracking-wider">MIN AGE</span>
                        <span className="font-mono text-xs font-bold text-neutral-300">{crew.minAge || 'SEE AGENCY'}</span>
                      </div>
                    </div>

                    <div className="space-y-2 font-sans text-xs text-neutral-300">
                      <div className="bg-surface/50 p-3 brutal-border">
                        <span className="block font-mono text-[10px] text-maritime uppercase tracking-widest font-bold mb-1">
                          COVERAGE RULES:
                        </span>
                        <p className="leading-relaxed">{crew.coverageRules}</p>
                      </div>

                      <div className="flex gap-2 items-start text-neutral-400 text-[11px]">
                        <AlertTriangle className="h-3.5 w-3.5 text-yellow-400 shrink-0 mt-0.5" />
                        <span>
                          Checked against the agency's own pages on {crew.checkedOn}. Rules and fees change, so confirm before you work.
                          {crew.feesUrl && <> <a href={crew.feesUrl} target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2 hover:text-white">Current fees</a>.</>}
                          {crew.contactInfo && <> Phone: {crew.contactInfo}.</>}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    {crew.howToApplyUrl && (
                      <a
                        href={crew.howToApplyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-maritime text-ink hover:bg-white px-4 py-2.5 font-mono text-xs uppercase tracking-widest font-bold transition-colors brutal-border flex items-center justify-center gap-2"
                      >
                        <UserCheck className="h-4 w-4" />
                        <span>{seasonState.toUpperCase()} LICENSING PAGE</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
            </Collapsible>

            {regulationData.fisheries.length > 0 && regulationData.fisheries.every((f) => f.source) ? (
              <p className="border-l-2 border-maritime/60 pl-3 text-neutral-300 font-mono text-[10px] uppercase tracking-widest leading-relaxed">
                Each fishery below was checked against the managing agency's own regulations (linked on the entry), and anything the regulations did not say was left out.
                Seasons that the agency sets each year by emergency order show no dates here. Regulations are re-issued every few years and change in between, so check the agency's current notices before you fish.
              </p>
            ) : (
              <p className="border-l-2 border-amber-400/60 pl-3 text-amber-200/90 font-mono text-[10px] uppercase tracking-widest leading-relaxed">
                The fisheries below are an unverified overview of typical seasons, gear and rules. They have not been checked against this year's agency notices, and seasons change by emergency order. Use them to get oriented, then check the agency's notices (linked above) before you fish.
              </p>
            )}

            {/* Fishery Filter & View Controls */}
            <div className="space-y-4 border-b border-maritime/30 pb-4">
              <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
                <div className="flex items-center gap-3">
                  <Calendar className="h-6 w-6 text-maritime shrink-0" />
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-display uppercase text-white leading-none">
                      Commercial Fisheries Calendar
                    </h3>
                    <span className="font-mono text-[10px] text-muted uppercase tracking-widest">
                      SHOWING {filteredFisheries.length} OF {regulationData.fisheries.length} FISHERIES FOR {seasonState.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* View Mode Toggle & Search */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
                    <input
                      type="text"
                      value={speciesSearch}
                      onChange={e => setSpeciesSearch(e.target.value)}
                      placeholder="Filter species, gear, or limits..."
                      className="w-full bg-ink brutal-border pl-8 pr-7 py-2 font-mono text-xs text-white placeholder-neutral-500 outline-none focus:border-maritime"
                    />
                    {speciesSearch && (
                      <button 
                        onClick={() => setSpeciesSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center brutal-border bg-ink p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        playRadioClick();
                        setViewMode('timeline');
                      }}
                      className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5 transition-colors ${
                        viewMode === 'timeline' ? 'bg-maritime text-ink font-bold' : 'text-muted hover:text-white'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" /> TIMELINE
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playRadioClick();
                        setViewMode('cards');
                      }}
                      className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5 transition-colors ${
                        viewMode === 'cards' ? 'bg-maritime text-ink font-bold' : 'text-muted hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" /> CARDS
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playRadioClick();
                        setViewMode('table');
                      }}
                      className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5 transition-colors ${
                        viewMode === 'table' ? 'bg-maritime text-ink font-bold' : 'text-muted hover:text-white'
                      }`}
                    >
                      <TableIcon className="h-3.5 w-3.5" /> TABLE
                    </button>
                  </div>
                </div>
              </div>

              {/* Month Scrubber & Seasonal Filters */}
              <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between pt-2">
                <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                  <span className="text-muted font-mono text-[10px] uppercase tracking-widest mr-1">
                    ACTIVE MONTH:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playRadioClick();
                      setOnlyActiveNow(!onlyActiveNow);
                      setOnlyPeakNow(false);
                      setSelectedMonthFilter(null);
                    }}
                    className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-all brutal-border flex items-center gap-1 ${
                      onlyActiveNow 
                        ? 'bg-green-500 text-ink font-bold border-green-400'
                        : 'bg-ink text-green-400 hover:bg-green-500/10 border-green-500/30'
                    }`}
                  >
                    <Clock className="h-3 w-3" /> ACTIVE NOW ({currentMonthName.slice(0, 3).toUpperCase()})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playRadioClick();
                      setOnlyPeakNow(!onlyPeakNow);
                      setOnlyActiveNow(false);
                      setSelectedMonthFilter(null);
                    }}
                    className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-all brutal-border flex items-center gap-1 ${
                      onlyPeakNow 
                        ? 'bg-yellow-400 text-ink font-bold border-yellow-300'
                        : 'bg-ink text-yellow-400 hover:bg-yellow-400/10 border-yellow-400/30'
                    }`}
                  >
                    <Award className="h-3 w-3" /> PEAK NOW
                  </button>

                  {/* 12 Month Pills */}
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
                    {MONTH_LABELS.map(m => {
                      const isCurrent = m.num === currentMonthNum;
                      const isSelected = selectedMonthFilter === m.num;
                      return (
                        <button
                          key={m.num}
                          type="button"
                          onClick={() => {
                            playRadioClick();
                            setOnlyActiveNow(false);
                            setOnlyPeakNow(false);
                            setSelectedMonthFilter(isSelected ? null : m.num);
                          }}
                          className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider transition-colors border ${
                            isSelected
                              ? 'bg-maritime text-ink font-bold border-maritime'
                              : isCurrent
                              ? 'bg-maritime/20 text-white border-maritime font-bold'
                              : 'bg-ink text-neutral-400 hover:text-white border-line'
                          }`}
                          title={`${m.name} ${isCurrent ? '(Current Month)' : ''}`}
                        >
                          {m.short}
                        </button>
                      );
                    })}
                  </div>

                  {(selectedMonthFilter !== null || onlyActiveNow || onlyPeakNow) && (
                    <button
                      onClick={() => {
                        setSelectedMonthFilter(null);
                        setOnlyActiveNow(false);
                        setOnlyPeakNow(false);
                      }}
                      className="text-muted hover:text-white font-mono text-[9px] uppercase tracking-wider ml-1"
                    >
                      [CLEAR MONTH]
                    </button>
                  )}
                </div>

                {/* Status Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-muted font-mono text-[10px] uppercase tracking-widest mr-1">
                    <Filter className="h-3 w-3 inline mr-0.5" /> STATUS:
                  </span>
                  {[
                    { id: 'ALL', label: 'ALL' },
                    { id: 'OPEN', label: 'OPEN' },
                    { id: 'QUOTA', label: 'QUOTA' },
                    { id: 'SEASONAL', label: 'SEASONAL' },
                    { id: 'RESTRICTED', label: 'RESTRICTED' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id as any)}
                      className={`px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest transition-colors brutal-border ${
                        statusFilter === tab.id
                          ? 'bg-maritime text-ink font-bold border-maritime'
                          : 'bg-ink text-neutral-400 hover:text-white hover:border-white/40'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Gear Filter Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/40">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-muted font-mono text-[10px] uppercase tracking-widest mr-1">
                    <Anchor className="h-3 w-3 inline mr-0.5 text-maritime" /> VESSEL GEAR:
                  </span>
                  {[
                    { id: 'ALL', label: 'ALL GEARS' },
                    { id: 'POTS', label: 'POTS & TRAPS' },
                    { id: 'NETS', label: 'GILLNET & SEINE' },
                    { id: 'HOOK', label: 'HOOK / TROLL / LONGLINE' },
                    { id: 'TRAWL', label: 'TRAWL & DREDGE' },
                    { id: 'DIVE', label: 'DIVE & HAND HARVEST' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setGearFilter(tab.id as any)}
                      className={`px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wider transition-colors brutal-border ${
                        gearFilter === tab.id
                          ? 'bg-white text-ink font-bold border-white'
                          : 'bg-ink text-neutral-400 hover:text-white hover:border-white/40'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                  {gearFilter !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setGearFilter('ALL')}
                      className="text-muted hover:text-white font-mono text-[9px] uppercase tracking-wider ml-1 underline decoration-dotted"
                    >
                      [RESET GEAR]
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Empty Search Result */}
            {filteredFisheries.length === 0 && (
              <div className="bg-ink brutal-border p-12 text-center my-6">
                <Anchor className="h-8 w-8 text-maritime/50 mx-auto mb-3" />
                <div className="font-mono text-sm uppercase tracking-widest text-white mb-2">NO MATCHING FISHERIES FOUND</div>
                <p className="font-sans text-xs text-neutral-400 max-w-md mx-auto mb-4">
                  No commercial entries match your current search "{speciesSearch}" and active filters in {seasonState}.
                </p>
                <button
                  onClick={() => { setSpeciesSearch(''); setStatusFilter('ALL'); setSelectedMonthFilter(null); setOnlyActiveNow(false); setOnlyPeakNow(false); }}
                  className="bg-maritime text-ink px-4 py-2 font-mono text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors brutal-border"
                >
                  RESET FILTERS
                </button>
              </div>
            )}

            {/* VIEW MODE 1: Interactive 12-Month Timeline Gantt Calendar */}
            {viewMode === 'timeline' && filteredFisheries.length > 0 && (
              <div className="md:hidden brutal-border bg-ink divide-y divide-line">
                {filteredFisheries.map((fishery, idx) => {
                  const st = typicalStatus(fishery);
                  const months = fishery.activeMonths ?? [];
                  return (
                    <details key={idx} className="group">
                      <summary className="list-none cursor-pointer px-3 py-2.5 flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block font-bold text-white font-sans text-sm leading-snug">{fishery.species}</span>
                          <span className="block font-mono text-[10px] uppercase tracking-widest text-muted mt-0.5 truncate">{fishery.regulatoryBody}</span>
                        </span>
                        <span className={`shrink-0 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider border font-bold text-center max-w-[7.5rem] leading-tight ${st.cls}`}>{st.label}</span>
                      </summary>
                      <div className="px-3 pb-3 space-y-1.5 font-sans text-xs text-neutral-300 leading-relaxed">
                        <p>{fishery.season}</p>
                        {months.length > 0 && <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Months on file: {MONTH_LABELS.filter((m) => months.includes(m.num)).map((m) => m.short).join(' ')}</p>}
                        {fishery.gearType && <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Gear: {fishery.gearType}</p>}
                        {sourceLine(fishery)}
                        {watchButton(fishery)}
                      </div>
                    </details>
                  );
                })}
              </div>
            )}

            {viewMode === 'timeline' && filteredFisheries.length > 0 && (
              <div className="hidden md:block overflow-x-auto brutal-border bg-ink">
                <table className="w-full text-left border-collapse font-sans text-xs">
                  <thead>
                    <tr className="border-b border-maritime/30 bg-surface text-maritime font-mono text-[10px] uppercase tracking-widest">
                      <th className="p-3 w-64 min-w-[220px]">Fishery & Agency</th>
                      <th className="p-3 w-28 text-center">Status</th>
                      {MONTH_LABELS.map(m => {
                        const isCurrent = m.num === currentMonthNum;
                        return (
                          <th 
                            key={m.num} 
                            className={`p-2.5 text-center font-mono text-[10px] ${
                              isCurrent ? 'bg-maritime/20 text-maritime font-bold border-x border-maritime/40' : 'text-neutral-400'
                            }`}
                          >
                            {m.short}
                            {isCurrent && <span className="block text-[8px] text-white">NOW</span>}
                          </th>
                        );
                      })}
                      <th className="p-3 min-w-[200px]">Season Window & Gear</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredFisheries.map((fishery, idx) => {
                      const activeMonths = fishery.activeMonths || [];
                      const peakMonths = fishery.peakMonths || [];
                      const isOpen = fishery.status.toLowerCase().includes('open') && !fishery.status.toLowerCase().includes('seasonally');
                      const isQuota = fishery.status.toLowerCase().includes('quota') || fishery.status.toLowerCase().includes('acl');
                      const isSeasonal = fishery.status.toLowerCase().includes('season') || fishery.status.toLowerCase().includes('upcoming');
                      const reportingTags = getReportingTags(fishery.reportingRequirements);

                      return (
                        <tr key={idx} className="hover:bg-surface/40 transition-colors">
                          <td className="p-3 align-middle">
                            <div className="font-bold text-white font-sans text-sm">{fishery.species}</div>
                            <div className="font-mono text-[10px] text-maritime uppercase tracking-widest mt-0.5">{fishery.regulatoryBody}</div>
                            {sourceLine(fishery)}
                            {watchButton(fishery)}
                          </td>

                          <td className="p-3 align-middle text-center whitespace-nowrap">
                            <span className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest border font-bold ${typicalStatus(fishery).cls}`}>
                              {typicalStatus(fishery).label}
                            </span>
                          </td>

                          {/* 12 Months Blocks. With no fixed months the dates are set by announcement, so no month is shown as closed. */}
                          {!activeMonths.length ? (
                            <td colSpan={12} className="p-1.5 text-center align-middle">
                              <div className="h-7 w-full rounded-sm bg-surface/30 flex items-center justify-center text-neutral-400 font-mono text-[9px] uppercase tracking-widest">
                                No fixed months: see the season text
                              </div>
                            </td>
                          ) : MONTH_LABELS.map(m => {
                            const isCurrent = m.num === currentMonthNum;
                            const isActive = activeMonths.includes(m.num);
                            const isPeak = peakMonths.includes(m.num);

                            return (
                              <td 
                                key={m.num} 
                                className={`p-1.5 text-center align-middle ${
                                  isCurrent ? 'bg-maritime/10 border-x border-maritime/30' : ''
                                }`}
                              >
                                {isPeak ? (
                                  <div 
                                    className="h-7 w-full rounded-sm bg-yellow-400 text-ink flex items-center justify-center font-mono text-[9px] font-bold shadow-sm"
                                    title={`${fishery.species}: PEAK SEASON in ${m.name}`}
                                  >
                                    PEAK
                                  </div>
                                ) : isActive ? (
                                  <div 
                                    className="h-7 w-full rounded-sm bg-maritime/80 text-ink flex items-center justify-center font-mono text-[8px] font-bold"
                                    title={`${fishery.species}: Open in ${m.name}`}
                                  >
                                    OPEN
                                  </div>
                                ) : (
                                  <div 
                                    className="h-7 w-full rounded-sm bg-surface/30 flex items-center justify-center text-neutral-600 font-mono text-[9px]"
                                    title={`${fishery.species}: Closed in ${m.name}`}
                                  >
                                    -
                                  </div>
                                )}
                              </td>
                            );
                          })}

                          <td className="p-3 align-middle text-xs">
                            <div className="font-medium text-white">{fishery.season}</div>
                            <div className="text-neutral-400 text-[11px] mt-0.5">{fishery.gearType || 'Various Gears'}</div>
                            {reportingTags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {reportingTags.map((t, ti) => (
                                  <span key={ti} className="px-1 py-0.2 bg-maritime/15 text-maritime text-[8px] font-mono font-bold">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* VIEW MODE 2: Cards View Mode */}
            {viewMode === 'cards' && filteredFisheries.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-3">
                {filteredFisheries.map((fishery, idx) => {
                  const reportingTags = getReportingTags(fishery.reportingRequirements);
                  const isQuota = fishery.status.toLowerCase().includes('quota') || fishery.status.toLowerCase().includes('acl');
                  const isOpen = fishery.status.toLowerCase().includes('open') && !fishery.status.toLowerCase().includes('seasonally');
                  const isSeasonal = fishery.status.toLowerCase().includes('season') || fishery.status.toLowerCase().includes('upcoming');
                  const activeMonths = fishery.activeMonths || [];
                  const peakMonths = fishery.peakMonths || [];

                  return (
                    <div key={idx} className="bg-ink brutal-border p-4 flex flex-col h-full hover:bg-surface/50 transition-colors">
                      <div className="flex justify-between items-start gap-4 mb-4">
                        <div>
                          <h3 className="text-2xl sm:text-3xl font-display uppercase text-white flex items-center gap-2.5">
                            <Anchor className="h-5 w-5 text-maritime shrink-0" />
                            {fishery.species}
                          </h3>
                          <div>{watchButton(fishery)}</div>
                          <span className="font-mono text-[10px] text-muted uppercase tracking-widest block mt-0.5">
                            AGENCY: {fishery.regulatoryBody}
                            {sourceLine(fishery)}
                          </span>
                        </div>
                        <span className={`px-3 py-1 font-mono text-[10px] uppercase tracking-widest border shrink-0 font-bold ${typicalStatus(fishery).cls}`}>
                          {typicalStatus(fishery).label}
                        </span>
                      </div>

                      {/* Mini Month Indicator Bar */}
                      <div className="flex items-center gap-0.5 mb-4 p-1 bg-surface brutal-border">
                        {!activeMonths.length ? (
                          <div className="flex-1 text-center py-1 font-mono text-[9px] uppercase tracking-widest text-neutral-400">No fixed months: see the season text</div>
                        ) : MONTH_LABELS.map(m => {
                          const isActive = activeMonths.includes(m.num);
                          const isPeak = peakMonths.includes(m.num);
                          const isCur = m.num === currentMonthNum;
                          return (
                            <div
                              key={m.num}
                              className={`flex-1 text-center py-1 font-mono text-[8px] font-bold ${
                                isPeak ? 'bg-yellow-400 text-ink' :
                                isActive ? 'bg-maritime text-ink' :
                                'text-neutral-600'
                              } ${isCur ? 'ring-1 ring-white' : ''}`}
                              title={`${m.name}: ${isPeak ? 'PEAK' : isActive ? 'OPEN' : 'CLOSED'}`}
                            >
                              {m.short[0]}
                            </div>
                          );
                        })}
                      </div>

                      {/* Reporting Badges */}
                      {reportingTags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {reportingTags.map((tag, tIdx) => (
                            <span key={tIdx} className="px-2 py-0.5 bg-maritime/15 text-maritime border border-maritime/30 font-mono text-[9px] uppercase tracking-wider font-bold">
                              REPORT: {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      
                      <div className="space-y-4 flex-grow">
                        <div className="flex items-start gap-3.5 pb-3 border-b border-line">
                          <Clock className="w-4 h-4 text-maritime shrink-0 mt-0.5" />
                          <div>
                            <span className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-0.5 font-bold">Season Window</span>
                            <span className="text-white font-sans text-sm font-medium">{fishery.season}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3.5 pb-3 border-b border-line">
                          <Info className="w-4 h-4 text-maritime shrink-0 mt-0.5" />
                          <div>
                            <span className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-0.5 font-bold">Authorized Gear</span>
                            <span className="text-white font-sans text-sm">{fishery.gearType || 'Various Commercial Gears'}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3.5">
                          <FileText className="w-4 h-4 text-maritime shrink-0 mt-0.5" />
                          <div className="w-full">
                            <span className="block text-maritime font-mono text-[10px] uppercase tracking-widest mb-1 font-bold">Commercial Limitations</span>
                            <p className="text-neutral-300 font-sans text-xs leading-relaxed mb-2">{fishery.description}</p>
                            {fishery.limitations && (
                              <div className="bg-surface/80 p-3 brutal-border mb-2 text-neutral-300 font-sans text-xs leading-relaxed">
                                <span className="font-mono text-[9px] text-maritime uppercase tracking-widest block font-bold mb-1">MANDATORY RESTRICTIONS:</span>
                                {fishery.limitations}
                              </div>
                            )}
                            {fishery.reportingRequirements && (
                              <p className="text-neutral-400 font-sans text-xs italic">
                                <strong className="text-white not-italic font-mono text-[10px] uppercase">Compliance: </strong>
                                {fishery.reportingRequirements}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* VIEW MODE 3: Wheelhouse Table View Mode */}
            {viewMode === 'table' && filteredFisheries.length > 0 && (
              <div className="overflow-x-auto brutal-border bg-ink">
                <table className="w-full text-left border-collapse font-sans text-xs">
                  <thead>
                    <tr className="border-b border-maritime/30 bg-surface text-maritime font-mono text-[10px] uppercase tracking-widest">
                      <th className="p-3">Species & Fishery</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Season Window</th>
                      <th className="p-3">Active Months</th>
                      <th className="p-3">Authorized Gear</th>
                      <th className="p-3">Key Limitations</th>
                      <th className="p-3">Mandatory Reporting</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredFisheries.map((fishery, idx) => {
                      const isQuota = fishery.status.toLowerCase().includes('quota') || fishery.status.toLowerCase().includes('acl');
                      const isOpen = fishery.status.toLowerCase().includes('open') && !fishery.status.toLowerCase().includes('seasonally');
                      const isSeasonal = fishery.status.toLowerCase().includes('season') || fishery.status.toLowerCase().includes('upcoming');
                      const reportingTags = getReportingTags(fishery.reportingRequirements);
                      const activeMonths = fishery.activeMonths || [];

                      return (
                        <tr key={idx} className="hover:bg-surface/40 transition-colors">
                          <td className="p-3 align-top">
                            <div className="font-bold text-white font-sans text-sm">{fishery.species}</div>
                            <div className="font-mono text-[10px] text-maritime uppercase tracking-widest mt-0.5">{fishery.regulatoryBody}</div>
                            {sourceLine(fishery)}
                            {watchButton(fishery)}
                          </td>
                          <td className="p-3 align-top whitespace-nowrap">
                            <span className={`px-2.5 py-1 font-mono text-[9px] uppercase tracking-widest border font-bold ${
                              isOpen ? 'text-green-400 border-green-500 bg-green-500/10' :
                              isQuota ? 'text-cyan-400 border-cyan-500 bg-cyan-500/10' :
                              isSeasonal ? 'text-yellow-400 border-yellow-500 bg-yellow-500/10' :
                              'text-red-400 border-red-500 bg-red-500/10'
                            }`}>
                              {fishery.status}
                            </span>
                          </td>
                          <td className="p-3 align-top font-medium text-white max-w-[200px]">{fishery.season}</td>
                          <td className="p-3 align-top font-mono text-[10px] text-neutral-300 whitespace-nowrap">
                            {activeMonths.length ? activeMonths.map(m => MONTH_LABELS[m - 1].short).join(', ') : 'None fixed'}
                          </td>
                          <td className="p-3 align-top text-neutral-300 max-w-[180px]">{fishery.gearType || 'Various'}</td>
                          <td className="p-3 align-top text-neutral-300 max-w-sm">
                            <div className="line-clamp-3 hover:line-clamp-none transition-all">
                              {fishery.limitations || fishery.description}
                            </div>
                          </td>
                          <td className="p-3 align-top max-w-[200px]">
                            <div className="flex flex-wrap gap-1 mb-1">
                              {reportingTags.map((tag, tIdx) => (
                                <span key={tIdx} className="px-1.5 py-0.5 bg-maritime/15 text-maritime border border-maritime/30 font-mono text-[8px] uppercase tracking-wider font-bold">
                                  {tag}
                                </span>
                              ))}
                            </div>
                            <span className="text-[11px] text-neutral-400 line-clamp-2">{fishery.reportingRequirements}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {!regulationData && !isLoading && !errorMsg && (
          <div className="bg-ink brutal-border p-16 text-center text-muted font-mono text-xs uppercase tracking-widest">
            Select a coastal region or state database above to access official Fish & Game regulations.
          </div>
        )}
      </div>

      {/* MODAL 1: 23-State Commercial Crew Licensing Directory */}
      {showCrewModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-surface brutal-border max-w-5xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-line pb-4">
              <div>
                <div className="flex items-center gap-2 text-green-400 font-mono text-xs uppercase tracking-widest font-bold">
                  <UserCheck className="h-4 w-4" /> 23-STATE DECKHAND COMPLIANCE MATRIX
                </div>
                <h2 className="text-3xl font-display uppercase text-white tracking-wide mt-1">
                  COMMERCIAL FISHING CREW LICENSING GUIDE
                </h2>
                <p className="text-neutral-400 text-xs font-mono uppercase tracking-wider mt-1">
                  Who needs a license to work as a deckhand in each state, checked against the agencies' own pages. Fees are on each agency's page.
                </p>
              </div>
              <button 
                onClick={() => setShowCrewModal(false)}
                className="text-neutral-400 hover:text-white p-1"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Quick summary alert: built from the data so it can't drift from the table below */}
            <div className="bg-ink p-4 brutal-border border-green-500/30">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-sans text-neutral-300">
                <div className="border border-line p-3 bg-surface/50">
                  <span className="font-bold text-green-400 block mb-1 font-mono uppercase text-[11px]">Crew need their own license</span>
                  {crewStatesBy(['Individual Crewmember License'])}.
                </div>
                <div className="border border-line p-3 bg-surface/50">
                  <span className="font-bold text-cyan-400 block mb-1 font-mono uppercase text-[11px]">Captain's or boat's license covers crew</span>
                  {crewStatesBy(['Captain or Boat License Covers Crew'])}. Some states give you a choice: {crewStatesBy(['Both / Choice'])}.
                </div>
                <div className="border border-line p-3 bg-surface/50">
                  <span className="font-bold text-yellow-400 block mb-1 font-mono uppercase text-[11px]">Not clear from the agency's pages</span>
                  {crewStatesBy(['Varies - Confirm With Agency'])}. Call the agency before you work.
                </div>
              </div>
              <p className="mt-3 text-[11px] text-neutral-400 leading-relaxed">
                Federal safety rules (46 CFR Part 28) apply on top of state rules: for example, a dockside Coast Guard safety exam for many vessels that operate beyond 3 nautical miles,
                and monthly drills led by someone trained to run them. Which rules apply depends on your vessel.{' '}
                <a href="https://www.ecfr.gov/current/title-46/chapter-I/subchapter-C/part-28" target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2 hover:text-white">Read Part 28</a>.
              </p>
            </div>

            {/* 23 States Table */}
            <div className="overflow-x-auto brutal-border bg-ink">
              <table className="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface text-maritime font-mono text-[10px] uppercase tracking-widest">
                    <th className="p-3">State</th>
                    <th className="p-3">License Name</th>
                    <th className="p-3">Coverage Type</th>
                    <th className="p-3">Own license?</th>
                    <th className="p-3">Key Coverage Rule</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-neutral-300">
                  {Object.keys(preloadedRegulations).map(st => {
                    const c = preloadedRegulations[st].crewLicensing;
                    if (!c) return null;
                    return (
                      <tr key={st} className="hover:bg-surface/40">
                        <td className="p-3 font-bold text-white font-sans whitespace-nowrap">{st}</td>
                        <td className="p-3 font-medium text-white">{c.licenseName}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 font-mono text-[9px] uppercase border font-bold ${crewKindStyle(c.licenseType)}`}>
                            {c.licenseType}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-xs text-white whitespace-nowrap">{c.required === true ? 'YES' : c.required === false ? 'NOT USUALLY' : 'ASK'}</td>
                        <td className="p-3 text-[11px] text-neutral-400 max-w-xs">{c.coverageRules}</td>
                        <td className="p-3 whitespace-nowrap">
                          {c.howToApplyUrl && (
                            <a
                              href={c.howToApplyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-maritime hover:text-white inline-flex items-center gap-1 font-mono text-[10px] underline"
                            >
                              AGENCY PAGE <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowCrewModal(false)}
                className="bg-maritime text-ink px-6 py-2.5 font-mono text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors brutal-border"
              >
                CLOSE DIRECTORY
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Federal Regional Councils & EEZ Jurisdictions */}
      {showCouncilModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-surface brutal-border max-w-4xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-line pb-4">
              <div>
                <div className="flex items-center gap-2 text-maritime font-mono text-xs uppercase tracking-widest font-bold">
                  <Compass className="h-4 w-4" /> FEDERAL JURISDICTION DIRECTORY
                </div>
                <h2 className="text-3xl font-display uppercase text-white tracking-wide mt-1">
                  REGIONAL FISHERY MANAGEMENT COUNCILS & EEZ
                </h2>
              </div>
              <button 
                onClick={() => setShowCouncilModal(false)}
                className="text-neutral-400 hover:text-white p-1"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* EEZ Boundaries Guide */}
            <div className="bg-ink p-4 brutal-border">
              <h3 className="font-mono text-xs text-maritime uppercase tracking-widest font-bold mb-2">
                MARITIME BOUNDARIES & JURISDICTION SUMMARY
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans text-neutral-300">
                <div className="border border-line p-3 bg-surface/50">
                  <span className="font-bold text-white block mb-1 font-mono uppercase text-[11px]">State Waters (0 - 3 Nautical Miles)</span>
                  Managed by state Fish & Game / Wildlife commissions. States control licensing, inside waters, sounds, estuaries, and nearshore fisheries.
                  <span className="block mt-1 text-[10px] text-maritime font-mono">*Exception: Texas, Florida Gulf Coast, and Puerto Rico extend to 9 nautical miles under the Submerged Lands Act.</span>
                </div>
                <div className="border border-line p-3 bg-surface/50">
                  <span className="font-bold text-white block mb-1 font-mono uppercase text-[11px]">Federal EEZ (3 - 200 Nautical Miles)</span>
                  Managed by NOAA Fisheries under Magnuson-Stevens Act through 8 Regional Fishery Management Councils. Enforces Annual Catch Limits (ACLs), IFQs, VMS, and federal observer programs.
                </div>
              </div>
            </div>

            {/* 8 Regional Councils + ASMFC */}
            <div className="space-y-3">
              <h3 className="font-mono text-xs text-maritime uppercase tracking-widest font-bold">
                REGIONAL COUNCILS MATRIX
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {[
                  {
                    code: 'NPFMC',
                    name: 'North Pacific Fishery Management Council',
                    waters: 'Alaska EEZ (Bering Sea, Aleutian Islands, Gulf of Alaska)',
                    mandate: 'Pollock, Pacific Cod, Sablefish/Halibut IFQ, King & Tanner Crab, Flatfish',
                    site: 'https://www.npfmc.org/'
                  },
                  {
                    code: 'PFMC',
                    name: 'Pacific Fishery Management Council',
                    waters: 'Washington, Oregon, California (3 - 200 nm)',
                    mandate: 'Pacific Groundfish Trawl Rationalization, Salmon, Coastal Pelagics, Highly Migratory Species',
                    site: 'https://www.pcouncil.org/'
                  },
                  {
                    code: 'WPRFMC',
                    name: 'Western Pacific Regional Fishery Management Council',
                    waters: 'Hawaii, American Samoa, Guam, Northern Mariana Islands',
                    mandate: 'Pelagic Longline Tuna (Ahi) & Swordfish, Deep 7 Bottomfish, Coral Reef Ecosystems',
                    site: 'https://www.wpcouncil.org/'
                  },
                  {
                    code: 'GMFMC',
                    name: 'Gulf of Mexico Fishery Management Council',
                    waters: 'Texas, Louisiana, Mississippi, Alabama, West Florida (9/3 - 200 nm)',
                    mandate: 'Gulf Reef Fish IFQ (Red Snapper, Grouper), Commercial Shrimp Trawl, Coastal Pelagics',
                    site: 'https://gulfcouncil.org/'
                  },
                  {
                    code: 'SAFMC',
                    name: 'South Atlantic Fishery Management Council',
                    waters: 'North Carolina, South Carolina, Georgia, East Florida (3 - 200 nm)',
                    mandate: 'Snapper Grouper Complex, Dolphin Wahoo, Golden Crab, Coastal Migratory Pelagics',
                    site: 'https://safmc.net/'
                  },
                  {
                    code: 'MAFMC',
                    name: 'Mid-Atlantic Fishery Management Council',
                    waters: 'New York, New Jersey, Delaware, Maryland, Virginia, North Carolina (3 - 200 nm)',
                    mandate: 'Summer Flounder, Scup, Black Sea Bass, Longfin/Illex Squid, Atlantic Mackerel, Surfclams',
                    site: 'https://www.mafmc.org/'
                  },
                  {
                    code: 'NEFMC',
                    name: 'New England Fishery Management Council',
                    waters: 'Maine, New Hampshire, Massachusetts, Rhode Island, Connecticut (3 - 200 nm)',
                    mandate: 'Atlantic Sea Scallop, Northeast Multispecies (Groundfish), Monkfish, Atlantic Herring, Skate',
                    site: 'https://www.nefmc.org/'
                  },
                  {
                    code: 'ASMFC',
                    name: 'Atlantic States Marine Fisheries Commission',
                    waters: 'Interstate Compact: All 15 Atlantic States (0 - 3 nm)',
                    mandate: 'Striped Bass, American Lobster, Blue Crab, Horseshoe Crab, Atlantic Menhaden, Shad/River Herring',
                    site: 'https://www.asmfc.org/'
                  },
                  {
                    code: 'PSC',
                    name: 'Pacific Salmon Commission (Fraser River Panel)',
                    waters: 'Bilateral Treaty: US & Canada (Puget Sound Area 7/7A, Fraser River runs)',
                    mandate: 'Transboundary Fraser River Sockeye and Pink salmon commercial in-season harvest orders and escapement management',
                    site: 'https://www.psc.org/'
                  },
                  {
                    code: 'PSMFC',
                    name: 'Pacific States Marine Fisheries Commission',
                    waters: 'Interstate Compact: AK, WA, OR, CA, ID',
                    mandate: 'Electronic catch accounting (PSMFC E-Tickets), PacFIN, AKFIN, CWT tagging, and inter-jurisdictional research coordination',
                    site: 'https://www.psmfc.org/'
                  },
                  {
                    code: 'IPHC',
                    name: 'International Pacific Halibut Commission',
                    waters: 'Bilateral Treaty: US & Canada (Convention Waters: Areas 2A, 2B, 2C, 3A, 3B, 4A-4E)',
                    mandate: 'Pacific Halibut commercial IFQ annual seasons, total allowable catch (TAC), size limits (32" min), and biological research',
                    site: 'https://www.iphc.int/'
                  }
                ].map((council, idx) => (
                  <div key={idx} className="bg-ink p-3.5 brutal-border border-line">
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-maritime">[{council.code}]</span>
                      <a 
                        href={council.site} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-neutral-400 hover:text-white inline-flex items-center gap-1 font-mono text-[10px]"
                      >
                        PORTAL <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="font-bold text-white font-sans text-xs mb-1">{council.name}</div>
                    <p className="text-neutral-400 text-[11px] mb-1"><strong className="text-neutral-300">Jurisdiction: </strong>{council.waters}</p>
                    <p className="text-neutral-400 text-[11px]"><strong className="text-neutral-300">Key Fisheries: </strong>{council.mandate}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Wheelhouse In-Season Hotlines & Verification Hub */}
            <div className="bg-ink p-4 brutal-border">
              <h3 className="font-mono text-xs text-maritime uppercase tracking-widest font-bold mb-2 flex items-center gap-1.5">
                <PhoneCall className="h-3.5 w-3.5" /> IN-SEASON EMERGENCY & QUOTA WHEELHOUSE HOTLINES
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs font-mono">
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">WDFW SALMON HOTLINE (PUGET SOUND)</span>
                  <span className="text-white font-bold">(360) 902-2500 / 1-866-880-5431</span>
                </div>
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">PSC FRASER RIVER PANEL (AREA 7/7A)</span>
                  <span className="text-white font-bold">(604) 666-0881</span>
                </div>
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">CDFW SQUID HARVEST TRACKING</span>
                  <span className="text-white font-bold">(831) 649-2870</span>
                </div>
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">RIDEM FLUKE & SQUID QUOTA</span>
                  <span className="text-white font-bold">(401) 423-1920</span>
                </div>
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">NYSDEC COMMERCIAL QUOTA LINE</span>
                  <span className="text-white font-bold">(631) 444-0444</span>
                </div>
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">NOAA OLE 24/7 ENFORCEMENT</span>
                  <span className="text-white font-bold">1-800-853-1964</span>
                </div>
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">NOAA VMS TECHNICAL DESK</span>
                  <span className="text-white font-bold">1-888-219-9228</span>
                </div>
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">USCG DISTRESS & SAR</span>
                  <span className="text-white font-bold">VHF CH 16 / DSC CH 70</span>
                </div>
                <div className="bg-surface/50 p-2.5 border border-line">
                  <span className="text-muted block text-[9px] uppercase">IPHC SEATTLE HEADQUARTERS</span>
                  <span className="text-white font-bold">(206) 634-1838</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowCouncilModal(false)}
                className="bg-maritime text-ink px-6 py-2.5 font-mono text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors brutal-border"
              >
                CLOSE DIRECTORY
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Commercial Gear & Minimum Gauges Cheatsheet */}
      {showGaugeModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-surface brutal-border max-w-4xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-line pb-4">
              <div>
                <div className="flex items-center gap-2 text-yellow-400 font-mono text-xs uppercase tracking-widest font-bold">
                  <Layers className="h-4 w-4" /> COMPLIANCE SPECIFICATIONS
                </div>
                <h2 className="text-3xl font-display uppercase text-white tracking-wide mt-1">
                  STANDARDIZED GEAR & LEGAL GAUGES
                </h2>
              </div>
              <button 
                onClick={() => setShowGaugeModal(false)}
                className="text-neutral-400 hover:text-white p-1"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="overflow-x-auto brutal-border bg-ink">
              <table className="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface text-maritime font-mono text-[10px] uppercase tracking-widest">
                    <th className="p-3">Species / Fishery</th>
                    <th className="p-3">Legal Carapace / Length Gauge</th>
                    <th className="p-3">Escape Vents / Ring Specs</th>
                    <th className="p-3">Mandatory Gear Rules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-neutral-300">
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">American Lobster (LCMA 1 - Gulf of Maine)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">3 1/4" min - 5.0" max carapace</td>
                    <td className="p-3">Rectangular: 1 15/16" x 5 3/4" or two 2 7/16" circular</td>
                    <td className="p-3">Mandatory v-notching of egg-bearing females. ALWTRP weak-rope (1,700 lb).</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">American Lobster (LCMA 6 - Long Island Sound)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">3 5/16" min - 5 1/4" max carapace</td>
                    <td className="p-3">Rectangular: 2" x 5 3/4" or two 2 5/8" circular</td>
                    <td className="p-3">Annual fall closure (Sept 8 - Nov 28). Zero tolerance on egg-bearing.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">Dungeness Crab (WA, OR, CA)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">6 1/4" caliper gauge (Males only)</td>
                    <td className="p-3">Two 4 1/4" or 4 3/8" escape rings in upper chamber</td>
                    <td className="p-3">120-thread untreated cotton rot cord on lids. Whale line reduction depth caps.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">Blue Crab (Chesapeake & Mid-Atlantic)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">5.0" hard crab spike-to-spike (3.5" peeler)</td>
                    <td className="p-3">Two 2 5/16" escape rings in upper chamber</td>
                    <td className="p-3">Creek/tributary Diamondback Terrapin Exclusion Devices (TEDs). Sponge ban.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">Atlantic Sea Scallop (NEFMC / MAFMC)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">4.0" dredge rings inside diameter</td>
                    <td className="p-3">10.0" twinetop mesh on offshore dredges</td>
                    <td className="p-3">Framework 39 DAS allocations. Strict 8-crew cap on open-access vessels.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">Summer Flounder / Fluke (Mid-Atlantic)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">14.0" minimum total length</td>
                    <td className="p-3">Trawl codend: 5.5" diamond or 6.0" square mesh</td>
                    <td className="p-3">State bimonthly quota thresholds. Mandatory landing phone-in hotlines.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">Gulf Shrimp (Penaeid Trawl)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">Legal 68-count/lb minimum (inshore)</td>
                    <td className="p-3">Certified top/bottom opening TEDs with 4" bar spacing</td>
                    <td className="p-3">Approved Bycatch Reduction Devices (BRDs) on all offshore otter trawls.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">Gulf Reef Fish (Red Snapper / Grouper IFQ)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">Red Snapper: 13" TL; Gag: 24" TL</td>
                    <td className="p-3">Non-stainless, non-offset circle hooks mandatory</td>
                    <td className="p-3">Dehooking tools, venting tools or descending devices required onboard.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-white font-sans">Pacific Halibut (IPHC / NOAA)</td>
                    <td className="p-3 font-mono text-xs text-yellow-400">32" head-on / 24" dressed head-off</td>
                    <td className="p-3">Circle hooks with bird scaring streamer lines</td>
                    <td className="p-3">IFQ individual quota tag accounting. 3-hour Prior Notice of Landing (PNOL).</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowGaugeModal(false)}
                className="bg-maritime text-ink px-6 py-2.5 font-mono text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors brutal-border"
              >
                CLOSE CHEATSHEET
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
