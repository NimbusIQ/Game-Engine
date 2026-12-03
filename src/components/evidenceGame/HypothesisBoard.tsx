import React, { useState } from 'react';
import { 
  Network, Plus, Trash2, Link as LinkIcon, Eye, 
  HelpCircle, Sparkles, CheckCircle2 
} from 'lucide-react';
import { INITIAL_HYPOTHESIS_NODES, INITIAL_HYPOTHESIS_LINKS } from './evidenceData';
import { HypothesisNode, HypothesisLink } from './types';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';

interface HypothesisBoardProps {
  pinnedNodes?: HypothesisNode[];
}

export const HypothesisBoard: React.FC<HypothesisBoardProps> = ({ pinnedNodes = [] }) => {
  const [nodes, setNodes] = useState<HypothesisNode[]>(() => {
    const merged = [...INITIAL_HYPOTHESIS_NODES];
    for (const p of pinnedNodes) {
      if (!merged.some((m) => m.id === p.id)) merged.push(p);
    }
    return merged;
  });
  const [links, setLinks] = useState<HypothesisLink[]>(INITIAL_HYPOTHESIS_LINKS);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<HypothesisNode['type']>('Evidence');

  React.useEffect(() => {
    if (pinnedNodes.length === 0) return;
    setNodes((prev) => {
      const next = [...prev];
      let changed = false;
      for (const p of pinnedNodes) {
        if (!next.some((n) => n.id === p.id)) {
          next.push(p);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [pinnedNodes]);

  const filterCategories = ['All', 'People', 'Places', 'Events', 'Evidence', 'Contradictions'];

  const handleNodeClick = (node: HypothesisNode) => {
    soundFx.playLaser(600);
    if (!selectedNodeId) {
      setSelectedNodeId(node.id);
    } else if (selectedNodeId === node.id) {
      setSelectedNodeId(null);
    } else {
      // Connect two nodes with red yarn string!
      const exists = links.some(
        l => (l.fromId === selectedNodeId && l.toId === node.id) ||
             (l.fromId === node.id && l.toId === selectedNodeId)
      );
      if (!exists) {
        setLinks([...links, { fromId: selectedNodeId, toId: node.id, label: 'Corroborates' }]);
        soundFx.playPowerup();
        mcpService.addPoints(10, `Hypothesis Connection Established: [${selectedNodeId}] <-> [${node.id}]`);
      }
      setSelectedNodeId(null);
    }
  };

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const newNode: HypothesisNode = {
      id: `h_${Date.now()}`,
      title: newTitle.trim(),
      type: newType,
      x: 100 + Math.random() * 500,
      y: 100 + Math.random() * 250,
      description: 'Custom investigator node pinned to corkboard.',
    };
    setNodes([...nodes, newNode]);
    setNewTitle('');
    soundFx.playNimbusPointDing();
  };

  const getNodeColor = (type: HypothesisNode['type']) => {
    switch (type) {
      case 'People': return 'border-amber-400 bg-amber-950/70 text-amber-200';
      case 'Places': return 'border-emerald-400 bg-emerald-950/70 text-emerald-200';
      case 'Events': return 'border-purple-400 bg-purple-950/70 text-purple-200';
      case 'Evidence': return 'border-cyan-400 bg-cyan-950/70 text-cyan-200';
      case 'Contradictions': return 'border-rose-400 bg-rose-950/70 text-rose-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/90 border border-white/10 p-5 rounded-3xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-bold">
              INVESTIGATIVE SYNTHESIS
            </span>
            <span className="text-xs text-slate-400 font-serif italic">
              "THE TRUTH IS A MAP... YOU HAVE TO BUILD IT."
            </span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-1">
            Connect The Dots: Build Your Hypotheses
          </h2>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {filterCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all border ${
                activeFilter === cat
                  ? 'bg-amber-400 text-black border-amber-400 font-black shadow-md shadow-amber-500/20'
                  : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Corkboard Stage */}
      <div className="relative bg-[#1A1412] border-4 border-[#3D2C22] rounded-3xl p-6 min-h-[500px] overflow-hidden shadow-[inset_0_0_80px_rgba(0,0,0,0.8)]">
        {/* Cork Texture Simulation Pattern */}
        <div 
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(#D97706 1px, transparent 1px), radial-gradient(#92400E 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
            backgroundPosition: '0 0, 12px 12px'
          }}
        />

        {/* Eye of Providence Center Watermark */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5">
          <Eye className="w-96 h-96 text-amber-500" />
        </div>

        {/* SVG Red Thread Yarn Lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
          {links.map((link, idx) => {
            const fromNode = nodes.find(n => n.id === link.fromId);
            const toNode = nodes.find(n => n.id === link.toId);
            if (!fromNode || !toNode) return null;
            if (activeFilter !== 'All' && (fromNode.type !== activeFilter || toNode.type !== activeFilter)) {
              return null;
            }

            return (
              <g key={idx}>
                {/* Red Yarn Shadow */}
                <line
                  x1={fromNode.x + 80}
                  y1={fromNode.y + 30}
                  x2={toNode.x + 80}
                  y2={toNode.y + 30}
                  stroke="rgba(0,0,0,0.6)"
                  strokeWidth="3.5"
                />
                {/* Red Thread */}
                <line
                  x1={fromNode.x + 80}
                  y1={fromNode.y + 30}
                  x2={toNode.x + 80}
                  y2={toNode.y + 30}
                  stroke="#EF4444"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                />
              </g>
            );
          })}
        </svg>

        {/* Interactive Pinned Index Cards */}
        <div className="relative z-20 w-full h-full min-h-[440px]">
          {nodes.map((node) => {
            const isSelected = selectedNodeId === node.id;
            const isHidden = activeFilter !== 'All' && node.type !== activeFilter;
            if (isHidden) return null;

            return (
              <div
                key={node.id}
                onClick={() => handleNodeClick(node)}
                style={{ left: `${node.x}px`, top: `${node.y}px` }}
                className={`absolute w-44 p-3 rounded-2xl border-2 cursor-pointer transition-all duration-200 shadow-xl select-none ${getNodeColor(node.type)} ${
                  isSelected ? 'scale-110 ring-4 ring-red-500 shadow-red-500/40 z-30' : 'hover:scale-105 z-20'
                }`}
              >
                {/* Wooden Pushpin on Top */}
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 w-4 h-4 rounded-full bg-red-600 border border-white shadow-md flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-white opacity-80" />
                </div>

                <div className="flex items-center justify-between text-[9px] font-mono uppercase font-bold text-slate-400 mb-1">
                  <span>{node.type}</span>
                  {isSelected && <span className="text-red-400 animate-pulse font-bold">LINKING...</span>}
                </div>

                <div className="text-xs font-black text-white leading-snug">
                  {node.title}
                </div>

                <p className="text-[10px] text-slate-300 mt-1 line-clamp-2 leading-tight">
                  {node.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Instructions Bar */}
        <div className="absolute bottom-4 left-6 right-6 bg-black/80 backdrop-blur-md p-3 rounded-2xl border border-white/10 flex items-center justify-between z-30 text-xs">
          <span className="text-slate-300 flex items-center gap-1.5 font-mono text-[11px]">
            <LinkIcon className="w-3.5 h-3.5 text-red-400" />
            Click two pins in sequence to stretch red connecting yarn. Pinned links: <span className="text-amber-400 font-bold">{links.length}</span>
          </span>
          <button
            onClick={() => setLinks([])}
            className="text-[10px] text-red-400 hover:underline font-mono"
          >
            Clear Yarn Threads
          </button>
        </div>
      </div>

      {/* Add New Investigation Pin Form */}
      <form onSubmit={handleAddNode} className="p-4 bg-slate-900 border border-white/10 rounded-2xl flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Pin New Node:
        </span>
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="e.g. World's Fair Demolition Photos, 1910 Jekyll Island Meeting..."
          className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
        />
        <select
          value={newType}
          onChange={(e) => setNewType(e.target.value as HypothesisNode['type'])}
          className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
        >
          <option value="People">People</option>
          <option value="Places">Places</option>
          <option value="Events">Events</option>
          <option value="Evidence">Evidence</option>
          <option value="Contradictions">Contradictions</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Pin to Board
        </button>
      </form>
    </div>
  );
};
