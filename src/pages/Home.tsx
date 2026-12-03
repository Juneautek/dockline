import { useState,useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer,Marker,Popup } from '../components/leaflet';
import Basemap from '../components/Basemap';
import { harborIcon } from '../components/harborIcon';
import { motion } from 'framer-motion';
import { Compass } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { harbors, totalFisheries } from '../data';
import { api } from '../lib/api';
import TacticalRadarScope from '../components/RadarScope';
import { playRadioClick } from '../utils/audio';

export default function Home() {
  const [totalJobs, setTotalJobs] = useState<number>(0);
  const [totalCrew, setTotalCrew] = useState<number>(0);
  const [zuluTime, setZuluTime] = useState<string>('');

  useEffect(() => {
    const updateZulu = () => {
      const now = new Date();
      setZuluTime(now.toUTCString().replace('GMT', 'UTC'));
    };
    updateZulu();
    const timer = setInterval(updateZulu, 1000);
    return () => clearInterval(timer);
  }, []);

  // Real counts only; the built-in examples are not counted.
  useEffect(() => {
    let cancelled = false;
    api.get<{ jobs: number; crew: number }>('/api/stats')
      .then((d) => { if (!cancelled) { setTotalJobs(d.jobs); setTotalCrew(d.crew); } })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="flex flex-col flex-1 w-full">
      {/* Hero Section */}
      <section className="relative min-h-[40vh] lg:min-h-[50vh] flex flex-col justify-center overflow-hidden px-4 sm:px-6 lg:px-12 pb-8">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-ink/10" />
        </div>
        
        <div className="relative z-10 max-w-[1600px] mx-auto w-full pt-8 lg:pt-16">
          {/* Live Fleet Telemetry Bar */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap items-center gap-3 sm:gap-6 mb-4 sm:mb-8 font-mono text-[10px] uppercase tracking-widest text-neutral-400 border-b border-line pb-3"
          >
            {zuluTime && (
              <div className="text-white flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-teal-400" />
                <span>{zuluTime}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-neutral-500">
              <span>23 STATES</span>
              <span>•</span>
              <span>{totalFisheries} FISHERIES WITH SOURCES</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-[11vw] lg:text-[7vw] font-display uppercase leading-[0.9] text-white m-0 tracking-tight">
              THE NETWORK
              <span className="block text-maritime">BELOW DECK</span>
            </h1>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="mt-6 sm:mt-12 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center"
          >
            <p className="text-sm md:text-base text-muted max-w-md font-mono uppercase tracking-widest leading-relaxed">
              A free network for commercial fishermen. Find your next crew or your next boat, and look up the harbors where you work.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 sm:ml-auto w-full sm:w-auto">
              <Link
                to="/jobs"
                onClick={() => playRadioClick()}
                className="bg-maritime text-ink px-8 py-3 sm:py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white text-center"
              >
                Crew: Find a Boat
              </Link>
              <Link
                to="/crew"
                onClick={() => playRadioClick()}
                className="brutal-border bg-ink text-white px-8 py-3 sm:py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-surface text-center"
              >
                Captains: Find Crew
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats / Quick Info */}
      <section className="brutal-border-y relative z-20">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-line">
            <div className="p-4 sm:p-6 lg:p-8 hover:bg-surface transition-colors">
              <h3 className="text-4xl lg:text-6xl font-display text-white mb-1">{totalJobs}</h3>
              <p className="text-maritime font-mono text-[10px] tracking-[0.2em] uppercase">Active Boat Postings</p>
            </div>
            
            <div className="p-4 sm:p-6 lg:p-8 hover:bg-surface transition-colors">
              <h3 className="text-4xl lg:text-6xl font-display text-white mb-1">{totalCrew}</h3>
              <p className="text-maritime font-mono text-[10px] tracking-[0.2em] uppercase">Available Deckhands</p>
            </div>

            <div className="p-4 sm:p-6 lg:p-8 hover:bg-surface transition-colors">
              <h3 className="text-4xl lg:text-6xl font-display text-white mb-1">{totalFisheries}</h3>
              <p className="text-maritime font-mono text-[10px] tracking-[0.2em] uppercase">Fisheries, Each With Its Source</p>
            </div>
            
            <div className="p-4 sm:p-6 lg:p-8 hover:bg-surface transition-colors">
              <h3 className="text-4xl lg:text-6xl font-display text-white mb-1">{harbors.length}</h3>
              <p className="text-maritime font-mono text-[10px] tracking-[0.2em] uppercase">Harbors On The Map</p>
            </div>
          </div>
        </div>
      </section>

      {/* Tactical Radar Scope Section */}
      <section className="py-6 sm:py-10 px-4 sm:px-6 lg:px-12 bg-ink/40 border-b border-line">
        <div className="max-w-[1600px] mx-auto">
          <TacticalRadarScope />
        </div>
      </section>

      {/* Map Section */}
      <section className="py-8 sm:py-14 px-4 sm:px-6 lg:px-12 bg-ink/50">
        <div className="max-w-[1600px] mx-auto">
          <div className="mb-4 sm:mb-6">
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-display uppercase text-white tracking-tight">
              ACTIVE HARBORS
            </h2>
            <p className="text-muted mt-2 font-mono text-xs uppercase tracking-widest max-w-2xl">
              Explore the most active commercial docks across the country. Click a pin to view local opportunities.
            </p>
          </div>

          <div className="brutal-border h-[380px] sm:h-[520px] w-full relative bg-surface">
            <MapContainer 
              center={[39.8283, -98.5795]} 
              zoom={4} 
              className="h-full w-full z-0"
              scrollWheelZoom={false}
            >
              <Basemap variant="dark" />
              {harbors.map((harbor) => (
                <Marker key={harbor.id} position={harbor.coordinates} icon={harborIcon}>
                  <Popup className="custom-popup">
                    <div className="p-2">
                      <h3 className="font-display text-2xl uppercase mb-2 text-white">{harbor.name}, {harbor.state}</h3>
                      <p className="text-xs text-muted mb-4 font-mono leading-relaxed">{harbor.description}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {harbor.primaryCatch.map(catch_ => (
                          <span key={catch_} className="brutal-border text-maritime text-[10px] px-2 py-1 font-mono uppercase">
                            {catch_}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-col gap-2 mt-5">
                        <Link 
                          to={`/map?harbor=${harbor.id}`}
                          onClick={() => playRadioClick()}
                          className="block text-center bg-maritime text-ink font-mono text-[10px] uppercase tracking-widest font-bold py-2.5 hover:bg-white transition-colors brutal-border"
                        >
                          Explore Harbor Intel & Aerial Recon →
                        </Link>
                        <Link 
                          to={`/jobs?harbor=${harbor.id}`}
                          onClick={() => playRadioClick()}
                          className="block text-center bg-surface text-white font-mono text-[10px] uppercase tracking-widest font-bold py-2 hover:bg-white hover:text-ink transition-colors brutal-border"
                        >
                          View Berth Jobs & Boats
                        </Link>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
