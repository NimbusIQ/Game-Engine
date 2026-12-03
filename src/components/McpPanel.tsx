import React, { useState, useEffect } from 'react';
import { mcpService } from '../services/mcpHandshakeService';
import { McpHandshakeState, NimbusSiteProfile } from '../types/game';
import {
  Network,
  RefreshCw,
  Terminal,
  Send,
  Shield,
  Wrench,
  Coins,
  Globe,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface McpPanelProps {
  onPointsSynced?: (points: number) => void;
  onOpenNimbusEditor?: () => void;
}

export const McpPanel: React.FC<McpPanelProps> = ({ onPointsSynced, onOpenNimbusEditor }) => {
  const [state, setState] = useState<McpHandshakeState>(mcpService.getState());
  const [profile, setProfile] = useState<NimbusSiteProfile>(mcpService.getNimbusProfile());
  const [isPinging, setIsPinging] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showTools, setShowTools] = useState(false);

  useEffect(() => {
    const unsubState = mcpService.subscribe(setState);
    const unsubProfile = mcpService.subscribeProfile(setProfile);
    return () => {
      unsubState();
      unsubProfile();
    };
  }, []);

  const handlePing = async () => {
    setIsPinging(true);
    await mcpService.pingHandshake();
    setIsPinging(false);
  };

  const handleSyncPoints = async () => {
    setIsSyncing(true);
    await mcpService.syncToManusIam();
    setIsSyncing(false);
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#38BDF8', '#0284C7', '#FACC15'],
    });
    if (onPointsSynced) onPointsSynced(state.nimbusPoints);
  };

  return (
    <div className="bg-slate-900/90 border border-cyan-500/30 rounded-2xl p-5 shadow-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Network className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                {profile.domain} · MCP 2026
              </h3>
              <span className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {state.status}
              </span>
            </div>
            <p className="text-[10px] text-cyan-400 font-mono tracking-tight">{state.account}</p>
          </div>
        </div>

        <button
          onClick={handlePing}
          disabled={isPinging}
          className="px-2.5 py-1 text-[10px] font-mono font-bold bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-slate-300 flex items-center gap-1.5 transition-all disabled:opacity-50"
          title="Send MCP Ping test"
        >
          <RefreshCw className={`w-3 h-3 ${isPinging ? 'animate-spin text-cyan-400' : ''}`} />
          {state.lastPingMs}ms
        </button>
      </div>

      {/* Nimbus iQ AI & Domain Sync Card */}
      <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-amber-200 truncate">{profile.brandName}</span>
          <span className="text-[10px] font-mono text-emerald-300 shrink-0">
            {profile.publishedTruthLayerIds.length} TruthLayer Docs
          </span>
        </div>
        <p className="text-slate-400 text-[10px] line-clamp-2">{profile.tagline}</p>
        {onOpenNimbusEditor && (
          <button
            onClick={onOpenNimbusEditor}
            className="w-full py-1.5 px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Edit {profile.domain} Data</span>
          </button>
        )}
      </div>

      {/* Nimbus Points Ledger Box */}
      <div className="p-3.5 bg-gradient-to-br from-cyan-950/40 via-slate-900 to-amber-950/20 border border-cyan-500/20 rounded-xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Coins className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Nimbus Points Ledger
              </span>
              <span className="text-[8px] bg-amber-500/10 text-amber-400 px-1.5 py-0.2 rounded border border-amber-500/20 font-mono">
                MCP Synced
              </span>
            </div>
            <div className="text-2xl font-black font-mono tracking-tight text-white flex items-baseline gap-1">
              {state.nimbusPoints}
              <span className="text-xs font-normal text-cyan-400">pts</span>
            </div>
          </div>
        </div>

        <button
          onClick={handleSyncPoints}
          disabled={isSyncing}
          className="px-3 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-black text-[10px] uppercase tracking-wider rounded-xl shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send className={`w-3 h-3 ${isSyncing ? 'animate-bounce' : ''}`} />
          {isSyncing ? 'Syncing...' : 'Sync Ledger'}
        </button>
      </div>

      {/* Info & Tools Bar */}
      <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
        <div className="flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-cyan-400" />
          <span>NIMBUS iQ AI · {profile.domain}</span>
        </div>
        <button
          onClick={() => setShowTools(!showTools)}
          className="text-cyan-400 hover:underline flex items-center gap-1 font-mono"
        >
          <Wrench className="w-3 h-3" />
          {showTools ? 'Hide MCP Tools' : `${state.availableTools.length} MCP Tools`}
        </button>
      </div>

      {/* Registered MCP Tools dropdown */}
      {showTools && (
        <div className="space-y-1.5 p-2 bg-black/40 rounded-xl border border-white/5 max-h-40 overflow-y-auto">
          {state.availableTools.map((t) => (
            <div key={t.name} className="p-2 bg-white/5 rounded-lg border border-white/5 text-[9px] font-mono">
              <div className="flex items-center justify-between text-cyan-300 font-bold">
                <span>{t.name}()</span>
                <span className="text-[8px] text-emerald-400 uppercase">Registered</span>
              </div>
              <p className="text-slate-400 mt-0.5 text-[9px]">{t.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Terminal Live Telemetry Log */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono uppercase tracking-widest px-1">
          <span className="flex items-center gap-1">
            <Terminal className="w-3 h-3 text-cyan-400" />
            MCP Protocol Feed (JSON-RPC 2.0)
          </span>
          <span>v{state.protocolVersion}</span>
        </div>
        <div className="h-24 overflow-y-auto bg-black/60 rounded-xl p-2.5 font-mono text-[9px] space-y-1 border border-white/5 scrollbar-thin scrollbar-thumb-white/10">
          {state.logs.slice(0, 8).map((log, idx) => (
            <div key={idx} className="flex items-start gap-1.5">
              <span className="text-slate-600 shrink-0">[{log.timestamp}]</span>
              <span
                className={
                  log.type === 'success'
                    ? 'text-emerald-400'
                    : log.type === 'warn'
                    ? 'text-amber-400'
                    : 'text-slate-300'
                }
              >
                {log.message}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
