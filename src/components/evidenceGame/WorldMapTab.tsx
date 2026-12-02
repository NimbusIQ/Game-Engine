import React, { useState } from 'react';
import { 
  Globe, Compass, Eye, Filter, CheckCircle, AlertTriangle, 
  Sparkles, BookOpen, ChevronRight, X, MapPin 
} from 'lucide-react';
import { WORLD_LOCATIONS } from './evidenceData';
import { HistoricalEra, WorldRegionLocation, EvidenceClassification } from './types';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';

export const WorldMapTab: React.FC = () => {
  const [selectedEra, setSelectedEra] = useState<HistoricalEra>('ALL');
  const [selectedLocation, setSelectedLocation] = useState<WorldRegionLocation | null>(WORLD_LOCATIONS[2]); // Default 1893 Fair
  const [searchQuery, setSearchQuery] = useState('');

  const filterOptions: { label: string; value: HistoricalEra }[] = [
    { label: 'ALL', value: 'ALL' },
    { label: 'ANCIENT', value: 'ANCIENT' },
    { label: 'MEDIEVAL', value: 'MEDIEVAL' },
    { label: 'COLONIAL', value: 'COLONIAL' },
    { label: 'MODERN', value: 'MODERN' },
    { label: 'SECRET SOCIETIES', value: 'SECRET_SOCIETIES' },
    { label: 'ARCHITECTURE', value: 'ARCHITECTURE' },
    { label: 'WAR & POWER', value: 'WAR_AND_POWER' },
  ];

  const filteredLocations = WORLD_LOCATIONS.filter((loc) => {
    const matchesEra = selectedEra === 'ALL' || loc.era === selectedEra;
    const matchesSearch = 
      loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.region.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.topics.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesEra && matchesSearch;
  });

  const handleSelectLocation = (loc: WorldRegionLocation) => {
    setSelectedLocation(loc);
    soundFx.playPowerup();
    mcpService.addPoints(5, `Explored Historical Node: ${loc.name}`);
  };

  const getClassificationColor = (c: EvidenceClassification) => {
    switch (c) {
      case 'DOCUMENTED': return 'bg-emerald-400 text-emerald-400';
      case 'DISPUTED': return 'bg-amber-400 text-amber-400';
      case 'SYMBOLIC': return 'bg-cyan-400 text-cyan-400';
      case 'UNSUPPORTED': return 'bg-rose-400 text-rose-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* World Map Header */}
      <div className="bg-slate-900/80 border border-white/10 p-5 rounded-3xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded font-bold">
              GLOBAL CARTOGRAPHY
            </span>
            <span className="text-xs text-slate-400 font-serif italic">
              "A MORE HONEST PAST • A BRIGHTER FUTURE."
            </span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-1">
            World Map: Places. People. Patterns.
          </h2>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-mono font-bold bg-black/40 px-4 py-2 rounded-2xl border border-white/5">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>Documented</span>
          </div>
          <div className="flex items-center gap-1.5 text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span>Disputed</span>
          </div>
          <div className="flex items-center gap-1.5 text-cyan-400">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span>Symbolic</span>
          </div>
          <div className="flex items-center gap-1.5 text-rose-400">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span>Unsupported</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {filterOptions.map((f) => (
          <button
            key={f.value}
            onClick={() => setSelectedEra(f.value)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all border ${
              selectedEra === f.value
                ? 'bg-amber-400 text-black border-amber-400 shadow-md shadow-amber-500/20 font-black'
                : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Map Stage + Detail Drawer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* World Map Canvas / Graphic (8 cols) */}
        <div className="lg:col-span-8 bg-[#040814] border border-cyan-500/30 rounded-3xl p-6 relative overflow-hidden shadow-2xl min-h-[480px] flex flex-col justify-between">
          
          {/* Top Label */}
          <div className="flex justify-between items-center z-10">
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" /> Interactive Coordinates Grid
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              Showing {filteredLocations.length} Geopolitical Nodes
            </span>
          </div>

          {/* SVG World Map Vector with High-Resolution Continents & Glowing Nodes */}
          <div className="relative w-full h-[360px] my-4 flex items-center justify-center">
            <svg viewBox="0 0 1000 500" className="w-full h-full text-cyan-900/40 fill-current">
              {/* Latitude / Longitude lines */}
              <defs>
                <pattern id="latlong" width="100" height="50" patternUnits="userSpaceOnUse">
                  <path d="M 100 0 L 0 0 0 50" fill="none" stroke="rgba(56, 189, 248, 0.08)" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="1000" height="500" fill="url(#latlong)" />

              {/* Continents Outline */}
              {/* North America */}
              <path d="M 120 70 Q 200 60 260 90 Q 280 130 250 170 Q 230 210 180 220 Q 150 200 120 160 Z" />
              {/* Central / Mesoamerica */}
              <path d="M 180 220 Q 220 250 250 280 Q 220 290 190 260 Z" />
              {/* South America */}
              <path d="M 250 280 Q 320 290 350 340 Q 340 420 280 460 Q 250 420 240 330 Z" />
              {/* Europe */}
              <path d="M 450 90 Q 540 80 570 130 Q 530 170 480 160 Q 440 140 450 90 Z" />
              {/* Africa */}
              <path d="M 460 170 Q 560 180 580 260 Q 550 360 500 400 Q 440 320 440 220 Z" />
              {/* Asia */}
              <path d="M 570 90 Q 750 70 850 120 Q 860 240 760 260 Q 640 220 570 140 Z" />
              {/* Australia / Oceania */}
              <path d="M 780 320 Q 860 310 880 370 Q 840 410 790 390 Z" />
            </svg>

            {/* Glowing Interactive Pins */}
            {filteredLocations.map((loc) => {
              const isSelected = selectedLocation?.id === loc.id;
              const colorClass = getClassificationColor(loc.classification);

              return (
                <button
                  key={loc.id}
                  onClick={() => handleSelectLocation(loc)}
                  style={{ left: `${loc.coordinates.x}%`, top: `${loc.coordinates.y}%` }}
                  className="absolute transform -translate-x-1/2 -translate-y-1/2 group focus:outline-none z-20"
                >
                  <div className="relative flex items-center justify-center">
                    {/* Pulsing ring */}
                    <span
                      className={`absolute w-6 h-6 rounded-full opacity-40 animate-ping ${
                        loc.classification === 'DOCUMENTED' ? 'bg-emerald-400' :
                        loc.classification === 'DISPUTED' ? 'bg-amber-400' :
                        loc.classification === 'SYMBOLIC' ? 'bg-cyan-400' : 'bg-rose-400'
                      }`}
                    />
                    {/* Node Dot */}
                    <div
                      className={`w-3.5 h-3.5 rounded-full border-2 border-black transition-transform duration-200 group-hover:scale-150 ${
                        isSelected ? 'scale-150 ring-2 ring-white' : ''
                      } ${
                        loc.classification === 'DOCUMENTED' ? 'bg-emerald-400' :
                        loc.classification === 'DISPUTED' ? 'bg-amber-400' :
                        loc.classification === 'SYMBOLIC' ? 'bg-cyan-400' : 'bg-rose-400'
                      }`}
                    />
                  </div>

                  {/* Tooltip on hover */}
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-5 hidden group-hover:block bg-black/90 text-white text-[10px] font-mono px-2.5 py-1 rounded-lg border border-white/20 whitespace-nowrap shadow-xl pointer-events-none z-30">
                    <div className="font-bold">{loc.name}</div>
                    <div className="text-[9px] text-slate-400 capitalize">{loc.region}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Regional Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10 text-[10px] font-mono">
            <div className="p-2 bg-white/5 rounded-xl">
              <span className="text-slate-500 uppercase block">North America</span>
              <span className="text-cyan-300 font-bold">Cahokia, World's Fairs</span>
            </div>
            <div className="p-2 bg-white/5 rounded-xl">
              <span className="text-slate-500 uppercase block">Europe</span>
              <span className="text-amber-300 font-bold">Vatican, Illuminati 1776</span>
            </div>
            <div className="p-2 bg-white/5 rounded-xl">
              <span className="text-slate-500 uppercase block">Africa</span>
              <span className="text-emerald-300 font-bold">Moorish Science, Fez</span>
            </div>
            <div className="p-2 bg-white/5 rounded-xl">
              <span className="text-slate-500 uppercase block">Modern Power</span>
              <span className="text-purple-300 font-bold">Central Banks, AI</span>
            </div>
          </div>
        </div>

        {/* Selected Location Drawer (4 cols) */}
        <div className="lg:col-span-4 bg-slate-900/90 border border-white/10 rounded-3xl p-6 flex flex-col justify-between space-y-4">
          {selectedLocation ? (
            <div className="space-y-4">
              {/* Region & Classification Badge */}
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  {selectedLocation.region}
                </span>
                <span
                  className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded font-bold ${
                    selectedLocation.classification === 'DOCUMENTED' ? 'bg-emerald-500/20 text-emerald-300' :
                    selectedLocation.classification === 'DISPUTED' ? 'bg-amber-500/20 text-amber-300' :
                    selectedLocation.classification === 'SYMBOLIC' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  ● {selectedLocation.classification}
                </span>
              </div>

              <div>
                <h3 className="text-xl font-black text-white">{selectedLocation.name}</h3>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selectedLocation.topics.map((t) => (
                    <span key={t} className="text-[9px] bg-white/5 text-slate-300 px-2 py-0.5 rounded-md font-mono">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-black/40 rounded-2xl border border-white/5 text-xs text-slate-300 leading-relaxed">
                {selectedLocation.summary}
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase text-amber-400 font-bold flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Historical Context
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedLocation.historicalContext}
                </p>
              </div>

              {/* Key Evidence Items */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                  Cataloged Evidence Items
                </span>
                <ul className="space-y-1 text-[11px] text-cyan-300 font-mono">
                  {selectedLocation.keyEvidenceItems.map((e, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <ChevronRight className="w-3 h-3 text-cyan-400" />
                      <span>{e}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Questions to Ponder */}
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-1 text-xs text-amber-200">
                <div className="font-bold text-[10px] font-mono uppercase text-amber-400">
                  Critical Thinking Inquiry
                </div>
                {selectedLocation.questionsToPonder.map((q, idx) => (
                  <p key={idx} className="font-serif italic text-[11px]">
                    "{q}"
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-20 text-slate-500 text-xs">
              Click any glowing coordinate node on the map to begin investigation.
            </div>
          )}

          <div className="p-3 bg-white/5 rounded-2xl border border-white/5 text-center text-[10px] text-slate-400 font-mono">
            NIMBUS iQ AI: Real History • Deeper Questions • Bigger Truth
          </div>
        </div>
      </div>
    </div>
  );
};
