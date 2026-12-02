import React, { useState } from 'react';
import { Trophy, Medal, Download, Trash2, X, CheckCircle, ShieldCheck, Award } from 'lucide-react';
import { driveStorageService } from '../services/driveStorageService';
import { HighScoreRecord } from '../types/game';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  scores: HighScoreRecord[];
  onRefreshScores: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  onClose,
  scores,
  onRefreshScores,
}) => {
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');

  if (!isOpen) return null;

  const filtered = filterDifficulty === 'all' 
    ? scores 
    : scores.filter(s => s.difficulty === filterDifficulty);

  const handleExport = () => {
    driveStorageService.exportHighScoresToHardDrive();
  };

  const handleClear = () => {
    if (window.confirm('Reset local leaderboard history?')) {
      localStorage.removeItem('game_studio_high_scores_v2');
      onRefreshScores();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-cyan-500/30 w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight text-white flex items-center gap-2">
                Persistent Hall of Fame
              </h2>
              <p className="text-xs text-slate-400">
                Persistent High Scores, Wave Milestones & MCP Verified Runs
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="px-6 py-3 border-b border-white/10 bg-black/20 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Filter:</span>
            {['all', 'easy', 'normal', 'hard', 'illuminati'].map((diff) => (
              <button
                key={diff}
                onClick={() => setFilterDifficulty(diff)}
                className={`text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase transition-all ${
                  filterDifficulty === diff
                    ? 'bg-cyan-500 text-black font-black'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="text-[10px] px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-slate-300 font-bold flex items-center gap-1 transition-all"
            >
              <Download className="w-3 h-3" /> Backup JSON
            </button>
            <button
              onClick={handleClear}
              className="text-[10px] px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg text-red-400 font-bold flex items-center gap-1 transition-all"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>
        </div>

        {/* Scores Table */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="space-y-2">
            {filtered.map((item, idx) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:border-cyan-500/30 transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono font-black text-xs ${
                    idx === 0 ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' :
                    idx === 1 ? 'bg-slate-300 text-black' :
                    idx === 2 ? 'bg-amber-700 text-white' : 'bg-black/40 text-slate-400'
                  }`}>
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-white">{item.playerName}</span>
                      {item.mcpVerified && (
                        <span className="flex items-center gap-0.5 text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
                          <ShieldCheck className="w-2.5 h-2.5" /> MCP Verified
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono mt-0.5">
                      <span className="uppercase text-cyan-400 font-bold">{item.difficulty}</span>
                      <span>Wave {item.wave}</span>
                      <span>Bosses: {item.bossesDefeated}</span>
                      <span>+{item.nimbusPointsEarned} Nimbus pts</span>
                      <span>{item.date}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-black font-mono text-cyan-300 tracking-tight">
                    {item.score}
                  </div>
                  <div className="text-[9px] uppercase tracking-widest text-slate-500 font-bold">
                    Score
                  </div>
                </div>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="text-center py-12 text-slate-500 text-xs">
                No scores recorded for this difficulty filter yet. Play a run to earn your place!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
