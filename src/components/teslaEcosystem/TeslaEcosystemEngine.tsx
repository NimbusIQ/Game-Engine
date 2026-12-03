import React, { useState, useEffect, useRef } from 'react';
import { 
  Zap, Sun, Droplets, Shield, Bell, Heart, 
  Cpu, Activity, RefreshCw, Radio, Sparkles,
  Layers, Volume2, ShieldCheck, Leaf
} from 'lucide-react';
import { HerbalMatrixModal } from './HerbalMatrixModal';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';

type GridProfile = 'balanced' | 'peak_solar' | 'emp_storm';

export const TeslaEcosystemEngine: React.FC = () => {
  // Live Simulated Metrics
  const [solarGeneration, setSolarGeneration] = useState(14.8); // kW
  const [batteryStorage, setBatteryStorage] = useState(94); // %
  const [waterHarvested, setWaterHarvested] = useState(380); // Liters/day
  const [schumannResonance, setSchumannResonance] = useState(7.83); // Hz
  const [empShieldActive, setEmpShieldActive] = useState(true);
  const [gridProfile, setGridProfile] = useState<GridProfile>('balanced');
  const [isSoundHealingPlaying, setIsSoundHealingPlaying] = useState(false);
  const [activeFrequency, setActiveFrequency] = useState<'432' | '528'>('432');
  const [isHerbalModalOpen, setIsHerbalModalOpen] = useState(false);
  const [activeSubsystemTab, setActiveSubsystemTab] = useState<'energy' | 'water' | 'ai' | 'security'>('energy');

  const soundTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (soundTimerRef.current !== null) {
        window.clearTimeout(soundTimerRef.current);
      }
    };
  }, []);

  // Real-time bounded simulation tick based on active GridProfile
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSolarGeneration((prev) => {
        const baseTarget = gridProfile === 'peak_solar' ? 18.6 : gridProfile === 'emp_storm' ? 9.2 : 14.8;
        const drift = (baseTarget - prev) * 0.2 + (Math.random() - 0.5) * 0.3;
        return Math.max(2.0, Math.min(24.0, +(prev + drift).toFixed(1)));
      });
      setWaterHarvested((prev) =>
        Math.min(1200, prev + (gridProfile === 'emp_storm' ? 3 : 1))
      );
      setBatteryStorage((prev) => {
        const drain = gridProfile === 'emp_storm' && empShieldActive ? -0.4 : gridProfile === 'peak_solar' ? 0.3 : 0.05;
        return Math.min(100, Math.max(15, +(prev + drain + (Math.random() - 0.5) * 0.1).toFixed(1)));
      });
      setSchumannResonance(gridProfile === 'emp_storm' ? 7.89 : 7.83);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [gridProfile, empShieldActive]);

  const handleToggleEmpShield = () => {
    const next = !empShieldActive;
    setEmpShieldActive(next);
    soundFx.playShieldDeflect();
    mcpService.addPoints(10, `Tesla EMP Protective Shield toggled: ${next ? 'ARMED' : 'STANDBY'}`);
  };

  const handlePlaySoundHealing = (freq: '432' | '528') => {
    if (soundTimerRef.current !== null) {
      window.clearTimeout(soundTimerRef.current);
    }
    setActiveFrequency(freq);
    setIsSoundHealingPlaying(true);
    soundFx.playIlluminatiRelic();
    mcpService.addPoints(5, `Sacred Solfeggio Frequency Activated: ${freq} Hz`);

    soundTimerRef.current = window.setTimeout(() => {
      setIsSoundHealingPlaying(false);
      soundTimerRef.current = null;
    }, 2500);
  };

  return (
    <div className="space-y-6">
      {/* Master Title Banner */}
      <div className="relative bg-gradient-to-r from-blue-950/80 via-slate-900 to-emerald-950/70 border-2 border-cyan-500/40 rounded-3xl p-6 sm:p-8 shadow-[0_0_90px_rgba(56,189,248,0.15)] overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2.5 py-0.5 rounded-full font-bold">
                SELF-SUSTAINING ARCHITECTURAL ECOSYSTEM
              </span>
              <span className="text-xs text-emerald-400 font-mono font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                100% OFF-GRID INDEPENDENT
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black italic tracking-tight uppercase text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-emerald-300 leading-tight">
              Ancient Wisdom • Tesla Energy • AI Intelligence
            </h1>
            <p className="text-xs sm:text-sm text-cyan-200/80 font-mono tracking-wide">
              A SELF-SUSTAINING ECOSYSTEM FOR BODY, MIND & PLANET
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-xl border border-cyan-500/30">
              {(
                [
                  { id: 'balanced', label: 'Balanced' },
                  { id: 'peak_solar', label: 'Peak Solar' },
                  { id: 'emp_storm', label: 'EMP Storm' },
                ] as const
              ).map((prof) => (
                <button
                  key={prof.id}
                  onClick={() => setGridProfile(prof.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                    gridProfile === prof.id
                      ? 'bg-cyan-400 text-black'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {prof.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsHerbalModalOpen(true)}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
            >
              <Leaf className="w-4 h-4" />
              <span>Herbal Pharmacopeia</span>
            </button>

            <button
              onClick={handleToggleEmpShield}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider border transition-all flex items-center gap-2 ${
                empShieldActive
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-lg shadow-cyan-500/30'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>EMP Dome: {empShieldActive ? 'ARMED' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Subsystem Focus Bar */}
        <div className="relative z-10 mt-4 pt-3 border-t border-cyan-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'energy', label: 'Energy Telemetry' },
                { id: 'water', label: 'Water Loop' },
                { id: 'ai', label: 'AI Load Balance' },
                { id: 'security', label: 'EMP & Perimeter' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                onClick={() => setActiveSubsystemTab(sub.id)}
                className={`px-3 py-1 rounded-lg font-mono text-[11px] border transition-colors ${
                  activeSubsystemTab === sub.id
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                    : 'bg-black/30 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
          <div className="font-mono text-[11px] text-cyan-300">
            {activeSubsystemTab === 'energy' && `Solar Array: ${solarGeneration} kW · Solid-State Buffer: ${batteryStorage}%`}
            {activeSubsystemTab === 'water' && `Canopy Capture: ${waterHarvested} L/day · UV/Ozonation Purity: 99.999%`}
            {activeSubsystemTab === 'ai' && `Grid Profile: ${gridProfile.toUpperCase()} · Schumann: ${schumannResonance} Hz`}
            {activeSubsystemTab === 'security' && `EMP Dome: ${empShieldActive ? 'ARMED (360° Geodesic)' : 'STANDBY'} · Acoustic Guard Active`}
          </div>
        </div>
      </div>

      {/* Main Simulation Viewport (3 Columns: Left Tesla Energy / Center Vector Residence / Right AI Command & Water) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Tesla Inspired Energy Systems (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-slate-900/90 border border-cyan-500/30 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-cyan-400 border-b border-white/10 pb-3">
              <Zap className="w-5 h-5" />
              <h3 className="font-black text-xs uppercase tracking-wider text-white">
                Tesla Inspired Energy Systems
              </h3>
            </div>

            <div className="space-y-3">
              {/* Wireless Energy Transmission */}
              <div className="p-3 bg-cyan-950/30 border border-cyan-500/20 rounded-2xl space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                  <span className="flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" /> Wireless Power Tower
                  </span>
                  <span className="font-mono text-emerald-400">12.4 kW</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">
                  High-frequency Wardenclyffe resonance transmitted cable-free to home receiver coils.
                </p>
              </div>

              {/* Earth Resonance (Schumann) */}
              <div className="p-3 bg-white/5 border border-white/5 rounded-2xl space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" /> Earth Resonance
                  </span>
                  <span className="font-mono text-amber-400">{schumannResonance} Hz</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">
                  Schumann resonance grounding harmonics balancing ambient household electromagnetic fields.
                </p>
              </div>

              {/* Solar Glass Roof */}
              <div className="p-3 bg-white/5 border border-white/5 rounded-2xl space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-yellow-300">
                  <span className="flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5" /> Solar & Sky Glass
                  </span>
                  <span className="font-mono text-cyan-400">{solarGeneration} kW</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">
                  Transparent architectural solar glass capturing UV & Infrared spectrums without unsightly panels.
                </p>
              </div>

              {/* Piezoelectric Surfaces */}
              <div className="p-3 bg-white/5 border border-white/5 rounded-2xl space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Piezoelectric Kinetic
                  </span>
                  <span className="font-mono text-emerald-400">Active</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">
                  Harvests kinetic impact energy from rain strikes, roof wind flutter, and footstep pavers.
                </p>
              </div>

              {/* Energy Storage */}
              <div className="p-3 bg-gradient-to-r from-blue-950/40 to-slate-900 border border-blue-500/30 rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-white">
                  <span>Battery & H2 Storage</span>
                  <span className="font-mono text-cyan-400">{batteryStorage}%</span>
                </div>
                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${batteryStorage}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] font-mono text-slate-400">
                  <span>Solid-State: 48 kWh</span>
                  <span>Green H2: 120 hrs</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sound Healing Church Bell Widget */}
          <div className="bg-slate-900/90 border border-amber-500/30 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between text-amber-400">
              <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5 text-white">
                <Bell className="w-4 h-4 text-amber-400" /> Sacred Sound Bell
              </span>
              <span className="text-[9px] font-mono bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded border border-amber-500/20">
                HARMONIC
              </span>
            </div>
            <p className="text-[10px] text-slate-300 leading-snug">
              Acoustic church bell tuned to Pythagorean solfeggio healing frequencies for biological cellular coherence.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handlePlaySoundHealing('432')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeFrequency === '432' && isSoundHealingPlaying
                    ? 'bg-amber-400 text-black border-amber-400 animate-pulse'
                    : 'bg-white/5 border-white/10 text-amber-300 hover:bg-white/10'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" /> 432 Hz Healing
              </button>
              <button
                onClick={() => handlePlaySoundHealing('528')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeFrequency === '528' && isSoundHealingPlaying
                    ? 'bg-amber-400 text-black border-amber-400 animate-pulse'
                    : 'bg-white/5 border-white/10 text-amber-300 hover:bg-white/10'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" /> 528 Hz DNA
              </button>
            </div>
          </div>
        </div>

        {/* Center Column: Interactive Architectural Vector Blueprint & EMP Dome (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative bg-[#050C16] border-2 border-cyan-500/30 rounded-3xl p-6 shadow-2xl min-h-[580px] overflow-hidden flex flex-col justify-between group">
            
            {/* Top Blueprint Badges */}
            <div className="flex justify-between items-start z-20">
              <div>
                <span className="text-[9px] font-mono uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded font-bold">
                  AUTONOMOUS LIVING MATRIX
                </span>
                <h3 className="text-xl font-black text-white mt-1 uppercase tracking-tight">
                  Tesla Harmonized Residence
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-xl bg-black/60 border border-white/10 text-[10px] font-mono text-cyan-300">
                  Solar Glass: {solarGeneration} kW
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-black/60 border border-white/10 text-[10px] font-mono text-emerald-300">
                  Water: {waterHarvested} L/day
                </span>
              </div>
            </div>

            {/* Architectural Vector Visual Representation with EMP Dome */}
            <div className="relative w-full h-[400px] flex items-center justify-center my-2">
              <svg viewBox="0 0 600 400" className="w-full h-full">
                <defs>
                  {/* Glowing Energy Gradient */}
                  <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.4" />
                    <stop offset="70%" stopColor="#0284C7" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#0369A1" stopOpacity="0.0" />
                  </linearGradient>
                  <radialGradient id="wirelessGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
                  </radialGradient>
                </defs>

                {/* Ground plane */}
                <ellipse cx="300" cy="330" rx="260" ry="40" fill="#0A1624" stroke="rgba(56, 189, 248, 0.2)" strokeWidth="1.5" />

                {/* EMP Shield Dome (if active) */}
                {empShieldActive && (
                  <g className="transition-all duration-700">
                    <path
                      d="M 60 330 A 240 220 0 0 1 540 330 Z"
                      fill="url(#shieldGrad)"
                      stroke="#38BDF8"
                      strokeWidth="2.5"
                      strokeDasharray="6 3"
                      className="animate-pulse"
                    />
                    {/* Geodesic Hexagonal Grid Rings */}
                    <ellipse cx="300" cy="180" rx="180" ry="30" fill="none" stroke="rgba(56, 189, 248, 0.25)" strokeDasharray="4 4" />
                    <ellipse cx="300" cy="240" rx="215" ry="35" fill="none" stroke="rgba(56, 189, 248, 0.25)" strokeDasharray="4 4" />
                  </g>
                )}

                {/* Wardenclyffe Wireless Power Tower (Left side) */}
                <g transform="translate(100, 110)">
                  {/* Tower Legs */}
                  <line x1="15" y1="220" x2="35" y2="40" stroke="#38BDF8" strokeWidth="2.5" />
                  <line x1="55" y1="220" x2="35" y2="40" stroke="#38BDF8" strokeWidth="2.5" />
                  {/* Cross braces */}
                  <line x1="20" y1="180" x2="50" y2="180" stroke="#38BDF8" strokeWidth="1.5" />
                  <line x1="25" y1="130" x2="45" y2="130" stroke="#38BDF8" strokeWidth="1.5" />
                  <line x1="28" y1="80" x2="42" y2="80" stroke="#38BDF8" strokeWidth="1.5" />
                  {/* Top Spherical Toroid */}
                  <ellipse cx="35" cy="35" rx="24" ry="14" fill="none" stroke="#38BDF8" strokeWidth="3" />
                  <circle cx="35" cy="35" r="8" fill="#38BDF8" />
                  {/* Radiating electromagnetic waves */}
                  <circle cx="35" cy="35" r="28" fill="none" stroke="rgba(56, 189, 248, 0.6)" strokeDasharray="3 3" className="animate-ping" />
                  <circle cx="35" cy="35" r="42" fill="none" stroke="rgba(56, 189, 248, 0.3)" strokeDasharray="4 4" />
                </g>

                {/* Main Harmonized House Structure */}
                <g transform="translate(200, 150)">
                  {/* House Base Walls */}
                  <rect x="20" y="90" width="220" height="90" fill="#0C1D30" stroke="#0284C7" strokeWidth="2" rx="4" />
                  
                  {/* Solar Glass Roof (Angular Sacred Geometry) */}
                  <polygon points="10,90 130,20 250,90" fill="#0369A1" stroke="#38BDF8" strokeWidth="2.5" />
                  {/* Glass facets */}
                  <line x1="70" y1="55" x2="190" y2="55" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
                  <line x1="130" y1="20" x2="130" y2="90" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />

                  {/* Stained Glass Harmonic Windows */}
                  <rect x="45" y="110" width="35" height="45" fill="none" stroke="#FACC15" strokeWidth="1.5" rx="2" />
                  <line x1="62.5" y1="110" x2="62.5" y2="155" stroke="#FACC15" strokeWidth="1" />
                  <line x1="45" y1="132.5" x2="80" y2="132.5" stroke="#FACC15" strokeWidth="1" />

                  <rect x="180" y="110" width="35" height="45" fill="none" stroke="#FACC15" strokeWidth="1.5" rx="2" />
                  <line x1="197.5" y1="110" x2="197.5" y2="155" stroke="#FACC15" strokeWidth="1" />
                  <line x1="180" y1="132.5" x2="215" y2="132.5" stroke="#FACC15" strokeWidth="1" />

                  {/* Copper Plated Portal Door */}
                  <rect x="115" y="125" width="30" height="55" fill="#92400E" stroke="#F59E0B" strokeWidth="1.5" rx="2" />
                  <circle cx="123" cy="155" r="2" fill="#FACC15" />

                  {/* Church Bell Campanile Tower (Sacred Solfeggio) */}
                  <g transform="translate(190, -40)">
                    <rect x="10" y="0" width="35" height="70" fill="#0C1D30" stroke="#F59E0B" strokeWidth="2" />
                    <polygon points="5,0 27.5,-25 50,0" fill="#92400E" stroke="#F59E0B" strokeWidth="2" />
                    {/* Bell Icon inside arch */}
                    <circle cx="27.5" cy="25" r="7" fill="#FACC15" />
                    <path d="M 22 28 Q 27.5 35 33 28" fill="#FACC15" />
                  </g>
                </g>

                {/* Tilapia Aquaponics Tank & Greenhouse (Right) */}
                <g transform="translate(420, 240)">
                  <rect x="0" y="20" width="90" height="60" fill="#042F2E" stroke="#10B981" strokeWidth="2" rx="6" />
                  {/* Water inside tank */}
                  <rect x="5" y="45" width="80" height="30" fill="rgba(16, 185, 129, 0.4)" rx="3" />
                  {/* Fish icon */}
                  <path d="M 30 60 Q 40 55 45 60 Q 50 65 40 65 Z" fill="#34D399" />
                  {/* Plants on top */}
                  <line x1="20" y1="20" x2="20" y2="8" stroke="#10B981" strokeWidth="2" />
                  <circle cx="20" cy="6" r="3" fill="#34D399" />
                  <line x1="45" y1="20" x2="45" y2="5" stroke="#10B981" strokeWidth="2" />
                  <circle cx="45" cy="4" r="3" fill="#34D399" />
                  <line x1="70" y1="20" x2="70" y2="8" stroke="#10B981" strokeWidth="2" />
                  <circle cx="70" cy="6" r="3" fill="#34D399" />
                </g>

                {/* Rain Capture 1,000,000 Fishing Line Canopy Streams */}
                <g stroke="rgba(56, 189, 248, 0.3)" strokeWidth="0.8" strokeDasharray="3 3">
                  {[180, 220, 260, 300, 340, 380, 420].map((rx) => (
                    <line key={rx} x1={rx} y1="40" x2={rx} y2="180" />
                  ))}
                </g>
              </svg>
            </div>

            {/* Center Bottom Subsystem Badges */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-[10px] font-mono text-slate-300 z-20">
              <div className="p-2 bg-black/40 rounded-xl border border-white/5">
                <span className="text-cyan-400 font-bold block">RAIN HARVEST</span>
                <span>1,000,000 Line Canopy</span>
              </div>
              <div className="p-2 bg-black/40 rounded-xl border border-white/5">
                <span className="text-emerald-400 font-bold block">AQUAPONICS</span>
                <span>Organic Tilapia & Herbs</span>
              </div>
              <div className="p-2 bg-black/40 rounded-xl border border-white/5">
                <span className="text-amber-400 font-bold block">CHOPPER FIREPLACE</span>
                <span>Antimicrobial Copper Pipes</span>
              </div>
            </div>
          </div>

          {/* Systems Integration Flow Timeline (Matches Center Bottom of Image 2) */}
          <div className="bg-slate-900/90 border border-white/10 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-cyan-400 font-bold">
                SYSTEMS INTEGRATION FLOW
              </span>
              <span className="text-[9px] font-mono text-emerald-400">Continuous 24/7 Loop</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-[10px] font-mono">
              <div className="p-2.5 bg-white/5 rounded-2xl border border-white/5 space-y-1">
                <Sun className="w-4 h-4 mx-auto text-amber-400" />
                <div className="font-bold text-white">Sun, Wind, Rain</div>
                <div className="text-[9px] text-slate-400">Harvest & Capture</div>
              </div>

              <div className="p-2.5 bg-white/5 rounded-2xl border border-white/5 space-y-1">
                <Zap className="w-4 h-4 mx-auto text-cyan-400" />
                <div className="font-bold text-white">EM Energy</div>
                <div className="text-[9px] text-slate-400">Store & Convert</div>
              </div>

              <div className="p-2.5 bg-white/5 rounded-2xl border border-white/5 space-y-1">
                <Cpu className="w-4 h-4 mx-auto text-purple-400" />
                <div className="font-bold text-white">AI Brain</div>
                <div className="text-[9px] text-slate-400">Optimize & Distribute</div>
              </div>

              <div className="p-2.5 bg-white/5 rounded-2xl border border-white/5 space-y-1">
                <Droplets className="w-4 h-4 mx-auto text-blue-400" />
                <div className="font-bold text-white">Power & Purify</div>
                <div className="text-[9px] text-slate-400">Grow Food & Support</div>
              </div>

              <div className="p-2.5 bg-gradient-to-br from-emerald-950/40 to-slate-900 rounded-2xl border border-emerald-500/30 space-y-1">
                <Sparkles className="w-4 h-4 mx-auto text-emerald-400" />
                <div className="font-bold text-emerald-300">Abundance</div>
                <div className="text-[9px] text-slate-300">Well-Being</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: AI Command Center, Water System & Security (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          
          {/* AI Command Center Box */}
          <div className="bg-slate-900/90 border border-purple-500/30 rounded-3xl p-5 shadow-2xl space-y-3">
            <div className="flex items-center gap-2 text-purple-400 border-b border-white/10 pb-3">
              <Cpu className="w-5 h-5" />
              <h3 className="font-black text-xs uppercase tracking-wider text-white">
                AI Command Center
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 bg-purple-950/20 rounded-xl border border-purple-500/20">
                <div className="font-bold text-purple-300 text-[11px]">Smart Home Brain</div>
                <div className="text-[10px] text-slate-300">Manages energy, HVAC & automation.</div>
              </div>

              <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                <div className="font-bold text-emerald-300 text-[11px]">Health & Wellness AI</div>
                <div className="text-[10px] text-slate-300">Monitors air quality & herbal protocols.</div>
              </div>

              <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                <div className="font-bold text-cyan-300 text-[11px]">Predictive Maintenance</div>
                <div className="text-[10px] text-slate-300">Self-healing grid & component life.</div>
              </div>

              <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                <div className="font-bold text-amber-300 text-[11px]">Resource Optimization</div>
                <div className="text-[10px] text-slate-300">Balances energy, water, food & waste.</div>
              </div>
            </div>
          </div>

          {/* Water Purification Subsystem */}
          <div className="bg-slate-900/90 border border-blue-500/30 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between text-blue-400 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Droplets className="w-5 h-5" />
                <h3 className="font-black text-xs uppercase tracking-wider text-white">
                  Multi-Stage Water Matrix
                </h3>
              </div>
              <span className="text-[9px] font-mono text-emerald-400">99.999% Pure</span>
            </div>

            <div className="space-y-1.5 text-[11px] font-mono text-slate-300">
              <div className="flex items-center justify-between p-1.5 bg-white/5 rounded-lg">
                <span>1. Multi-Stage Filter:</span>
                <span className="text-cyan-300">Sand, Carbon, Ceramic</span>
              </div>
              <div className="flex items-center justify-between p-1.5 bg-white/5 rounded-lg">
                <span>2. Ozonation:</span>
                <span className="text-emerald-300">Eliminates Pathogens</span>
              </div>
              <div className="flex items-center justify-between p-1.5 bg-white/5 rounded-lg">
                <span>3. UV Sterilization:</span>
                <span className="text-blue-300">Final Molecular Purity</span>
              </div>
              <div className="flex items-center justify-between p-1.5 bg-white/5 rounded-lg">
                <span>4. Smart Distribution:</span>
                <span className="text-amber-300">Drinking, Cooling, Crops</span>
              </div>
            </div>
          </div>

          {/* Security & EMP Protection Card */}
          <div className="bg-slate-900/90 border border-cyan-500/30 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between text-cyan-400 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                <h3 className="font-black text-xs uppercase tracking-wider text-white">
                  Security & Protection
                </h3>
              </div>
              <span className={`text-[9px] font-mono px-2 py-0.5 rounded ${empShieldActive ? 'bg-cyan-500/20 text-cyan-300' : 'bg-red-500/20 text-red-300'}`}>
                {empShieldActive ? 'DOME ACTIVE' : 'STANDBY'}
              </span>
            </div>

            <div className="space-y-1.5 text-[10px] text-slate-300">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>EMP & Solar Flare Protective Dome</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Drone Detection & 360° Perimeter Defense</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Biometric & Energy Signature Access</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Foundational Badges at Bottom (Exact match to Image 2 bottom row) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-2">
        <div className="p-4 bg-slate-900/80 border border-white/10 rounded-2xl text-center space-y-1.5 hover:border-emerald-500/40 transition-colors">
          <Heart className="w-5 h-5 mx-auto text-emerald-400" />
          <div className="text-xs font-black uppercase text-white">Holistic Health</div>
          <p className="text-[10px] text-slate-400 leading-tight">
            Herbs, clean water, fresh food, sound healing, clean air
          </p>
        </div>

        <div className="p-4 bg-slate-900/80 border border-white/10 rounded-2xl text-center space-y-1.5 hover:border-yellow-500/40 transition-colors">
          <RefreshCw className="w-5 h-5 mx-auto text-yellow-400" />
          <div className="text-xs font-black uppercase text-white">Zero Waste</div>
          <p className="text-[10px] text-slate-400 leading-tight">
            Recycle, compost, reuse, regenerate closed-loop nutrient cycles
          </p>
        </div>

        <div className="p-4 bg-slate-900/80 border border-white/10 rounded-2xl text-center space-y-1.5 hover:border-cyan-500/40 transition-colors">
          <Zap className="w-5 h-5 mx-auto text-cyan-400" />
          <div className="text-xs font-black uppercase text-white">Off Grid Freedom</div>
          <p className="text-[10px] text-slate-400 leading-tight">
            Energy & water independence 24/7 with zero utility bills
          </p>
        </div>

        <div className="p-4 bg-slate-900/80 border border-white/10 rounded-2xl text-center space-y-1.5 hover:border-amber-500/40 transition-colors">
          <Sparkles className="w-5 h-5 mx-auto text-amber-400" />
          <div className="text-xs font-black uppercase text-white">Ancient Wisdom</div>
          <p className="text-[10px] text-slate-400 leading-tight">
            Proven remedies, sacred design, harmony with natural law
          </p>
        </div>

        <div className="p-4 bg-slate-900/80 border border-white/10 rounded-2xl text-center space-y-1.5 hover:border-purple-500/40 transition-colors">
          <Cpu className="w-5 h-5 mx-auto text-purple-400" />
          <div className="text-xs font-black uppercase text-white">Future Ready</div>
          <p className="text-[10px] text-slate-400 leading-tight">
            AI, automation, EMP security, resilient civil protection
          </p>
        </div>
      </div>

      {/* Herbal Pharmacopeia Modal */}
      <HerbalMatrixModal
        isOpen={isHerbalModalOpen}
        onClose={() => setIsHerbalModalOpen(false)}
      />
    </div>
  );
};
