import React, { useState } from 'react';
import {
  Terminal,
  Package,
  Compass,
  Sparkles,
  Combine,
  BookOpen,
  FileText,
  Newspaper,
  Camera,
  Map as MapIcon,
  Award,
  ArrowLeftRight,
} from 'lucide-react';
import {
  COMMAND_ROOMS,
  INVENTORY_CATALOG,
  COMBINE_RECIPES,
} from './evidenceData';
import { InventoryItem } from './types';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';
import { getTruthLayerRecordById, isTruthLayerBridgeEligible } from '../../truthLayer/registry';

const COMMAND_VERBS = [
  'LOOK',
  'EXAMINE',
  'TAKE',
  'USE',
  'OPEN',
  'CLOSE',
  'INVENTORY',
  'MAP',
  'HELP',
  'QUIT',
] as const;

const ROOM_TRUTHLAYER_MAP: Record<string, string> = {
  chaco_canyon: 'tl_chaco_dendro_850',
  vatican_archives: 'tl_vatican_1537',
  worlds_fair: 'tl_chicago_1893_fair',
  royal_society: 'tl_opticks_1730',
};

interface CommandParserHUDProps {
  onNavigateTab?: (tab: 'world_map' | 'verdict' | 'overview') => void;
  appliedTruthLayerIds?: string[];
  onDeployToSovereignEarth?: (recordId: string) => void;
}

const INITIAL_EIGHT_INVENTORY_IDS = [
  'item_explorers_notebook',
  'item_arch_plans',
  'item_census_1850',
  'item_newspaper_article',
  'item_mayan_replica',
  'item_photo_capitol',
  'item_fire_map',
  'item_expert_testimony',
];

function getItemVisualIcon(id: string) {
  switch (id) {
    case 'item_explorers_notebook':
      return <BookOpen className="w-4 h-4 text-amber-400" />;
    case 'item_arch_plans':
    case 'item_census_1850':
      return <FileText className="w-4 h-4 text-amber-300" />;
    case 'item_newspaper_article':
      return <Newspaper className="w-4 h-4 text-slate-300" />;
    case 'item_photo_capitol':
      return <Camera className="w-4 h-4 text-sky-300" />;
    case 'item_fire_map':
      return <MapIcon className="w-4 h-4 text-rose-300" />;
    case 'item_expert_testimony':
      return <Award className="w-4 h-4 text-emerald-300" />;
    default:
      return <Compass className="w-4 h-4 text-amber-400" />;
  }
}

export const CommandParserHUD: React.FC<CommandParserHUDProps> = ({
  onNavigateTab,
  appliedTruthLayerIds = [],
  onDeployToSovereignEarth,
}) => {
  const [currentRoomId, setCurrentRoomId] = useState<string>('chaco_canyon');
  const [inventoryIds, setInventoryIds] = useState<string[]>(INITIAL_EIGHT_INVENTORY_IDS);
  const [synthesizedItems, setSynthesizedItems] = useState<Record<string, InventoryItem>>({});
  const [openStates, setOpenStates] = useState<Record<string, boolean>>({});
  const [combineSelection, setCombineSelection] = useState<string[]>([]);
  const [commandInput, setCommandInput] = useState<string>('');
  const [logEntries, setLogEntries] = useState<Array<{ cmd?: string; text: string; tone?: 'normal' | 'accent' | 'success' }>>([
    {
      text: 'Chaco Canyon Field Session initialized with 8 baseline archival artifacts. Use the command verb bar, combine pairs in Inventory, or type north/east/south/west.',
      tone: 'accent',
    },
  ]);

  const room = COMMAND_ROOMS[currentRoomId];
  const roomRecordId = ROOM_TRUTHLAYER_MAP[currentRoomId];
  const roomRecord = roomRecordId ? getTruthLayerRecordById(roomRecordId) : undefined;
  const roomBridgeEligible = roomRecord ? isTruthLayerBridgeEligible(roomRecord) : false;
  const roomAlreadyBridged = Boolean(roomRecordId && appliedTruthLayerIds.includes(roomRecordId));
  const allCatalog: Record<string, InventoryItem> = {
    ...INVENTORY_CATALOG,
    ...synthesizedItems,
  };

  const pushLog = (text: string, cmd?: string, tone: 'normal' | 'accent' | 'success' = 'normal') => {
    setLogEntries((prev) => [{ cmd, text, tone }, ...prev].slice(0, 30));
  };

  const executeVerb = (rawVerb: string) => {
    const clean = rawVerb.trim().toLowerCase();
    if (!clean) return;

    const parts = clean.split(/\s+/);
    const verb = parts[0];

    // Check directional movement
    if (['north', 'south', 'east', 'west'].includes(verb)) {
      const nextId = room.exits[verb];
      if (nextId && COMMAND_ROOMS[nextId]) {
        setCurrentRoomId(nextId);
        soundFx.playPowerup();
        pushLog(`Moved ${verb.toUpperCase()} into ${COMMAND_ROOMS[nextId].title}.`, rawVerb, 'accent');
      } else {
        pushLog(`No passage lies ${verb.toUpperCase()} from ${room.title}. Available exits: ${Object.keys(room.exits).join(', ').toUpperCase()}.`, rawVerb);
      }
      return;
    }

    switch (verb) {
      case 'look':
        soundFx.playLaser(440);
        pushLog(`${room.description}\nExits: ${Object.keys(room.exits).map((e) => e.toUpperCase()).join(' · ')}`, 'LOOK');
        break;

      case 'examine':
        soundFx.playLaser(560);
        pushLog(room.inspectDetail, 'EXAMINE', 'accent');
        break;

      case 'take': {
        const item = INVENTORY_CATALOG[room.takeableItemId];
        if (!item) {
          pushLog('Nothing recoverable remains in this chamber.', 'TAKE');
          break;
        }
        if (inventoryIds.includes(item.id)) {
          pushLog(`${item.name} is already secured in your inventory.`, 'TAKE');
        } else {
          setInventoryIds((prev) => [...prev, item.id]);
          soundFx.playNimbusPointDing();
          mcpService.addPoints(20, `Artifact Recovered: ${item.name}`);
          pushLog(`Acquired [${item.name}] (${item.classification}). Added to investigation inventory.`, 'TAKE', 'success');
        }
        break;
      }

      case 'use': {
        if (combineSelection.length === 1) {
          const item = allCatalog[combineSelection[0]];
          pushLog(`Applied ${item?.name || 'selected item'} to ${room.title} survey instruments. Cross-reference recorded.`, 'USE', 'success');
          soundFx.playPowerup();
        } else {
          pushLog('Select an artifact from your Inventory grid first, then execute USE or COMBINE ITEMS.', 'USE');
        }
        break;
      }

      case 'open':
        setOpenStates((prev) => ({ ...prev, [room.id]: true }));
        soundFx.playPowerup();
        pushLog(`Opened ${room.openableTarget}: ${room.openResult}`, 'OPEN', 'success');
        break;

      case 'close':
        setOpenStates((prev) => ({ ...prev, [room.id]: false }));
        soundFx.playLaser(320);
        pushLog(`Closed and sealed ${room.openableTarget}.`, 'CLOSE');
        break;

      case 'inventory': {
        const names = inventoryIds.map((id) => allCatalog[id]?.name || id);
        pushLog(`Carried Artifacts (${names.length}): ${names.join(' · ')}`, 'INVENTORY', 'accent');
        break;
      }

      case 'map':
        onNavigateTab?.('world_map');
        break;

      case 'help':
        pushLog(
          'Commands: LOOK, EXAMINE, TAKE, USE, OPEN, CLOSE, INVENTORY, MAP, QUIT, or directions NORTH / SOUTH / EAST / WEST.',
          'HELP',
          'accent'
        );
        break;

      case 'quit':
        onNavigateTab?.('overview');
        break;

      default:
        pushLog(`Unrecognized command "${rawVerb}". Click a verb button or type HELP.`, rawVerb);
        break;
    }
  };

  const handleToggleCombineSlot = (itemId: string) => {
    setCombineSelection((prev) => {
      if (prev.includes(itemId)) return prev.filter((id) => id !== itemId);
      if (prev.length >= 2) return [prev[1], itemId];
      return [...prev, itemId];
    });
  };

  const handleCombineItems = () => {
    if (combineSelection.length !== 2) {
      pushLog('Select exactly two artifacts in the Inventory Grid before combining.', 'COMBINE ITEMS');
      return;
    }
    const [a, b] = combineSelection;
    const recipe = COMBINE_RECIPES.find(
      (r) => (r.itemA === a && r.itemB === b) || (r.itemA === b && r.itemB === a)
    );

    if (!recipe) {
      soundFx.playExplosion(false);
      pushLog(
        `No empirical synthesis found between ${allCatalog[a]?.name} and ${allCatalog[b]?.name}. Try pairing Chaco Slate + Newton Prism, or Papal Decree + Burnham Folio.`,
        'COMBINE ITEMS'
      );
      return;
    }

    if (inventoryIds.includes(recipe.result.id)) {
      pushLog(`Synthesis already completed: ${recipe.result.name}.`, 'COMBINE ITEMS');
      return;
    }

    setSynthesizedItems((prev) => ({ ...prev, [recipe.result.id]: recipe.result }));
    setInventoryIds((prev) => [...prev, recipe.result.id]);
    setCombineSelection([]);
    soundFx.playIlluminatiRelic();
    mcpService.addPoints(45, `Evidence Synthesized: ${recipe.result.name}`);
    pushLog(`Synthesis Unlocked: [${recipe.result.name}] — ${recipe.discoveryNote}`, 'COMBINE ITEMS', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Room Stage Card with Dark Gold HUD & Artwork Backdrop */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/35 bg-[#0D1018]">
        <img
          src="/assets/aistudio/Illuminati__The_Evidence_Game_f73008d9.png"
          alt="Evidence Command Room Panorama"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090B10]/95 via-[#090B10]/85 to-[#090B10]/95 pointer-events-none" />

        <div className="relative z-10 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-amber-500/20 pb-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-amber-400">
                {room.eraLabel} · {room.regionLabel}
              </div>
              <h2 className="font-display text-2xl font-bold text-amber-100">{room.title}</h2>
            </div>

            {/* Quick Chamber Selector */}
            <div className="flex flex-wrap items-center gap-1.5 bg-black/60 p-1 rounded-xl border border-slate-800">
              {Object.values(COMMAND_ROOMS).map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setCurrentRoomId(r.id);
                    pushLog(`Entered ${r.title}.`, undefined, 'accent');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    currentRoomId === r.id
                      ? 'bg-amber-500 text-black font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {r.id === 'chaco_canyon'
                    ? 'Chaco Canyon'
                    : r.id === 'vatican_archives'
                    ? 'Vatican'
                    : r.id === 'worlds_fair'
                    ? '1893 Fair'
                    : 'Opticks 1730'}
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed max-w-3xl">{room.description}</p>

          {/* Exits & Openable Target Status */}
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-amber-400" /> Exits:
              </span>
              {Object.keys(room.exits).map((dir) => (
                <button
                  key={dir}
                  onClick={() => executeVerb(dir)}
                  className="px-2.5 py-1 rounded bg-slate-900/90 border border-amber-500/30 text-amber-300 hover:bg-amber-500 hover:text-black uppercase transition-colors"
                >
                  {dir}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-slate-400">
                Container ({room.openableTarget}):{' '}
                <span className={openStates[room.id] ? 'text-emerald-400' : 'text-amber-300'}>
                  {openStates[room.id] ? 'Open' : 'Sealed'}
                </span>
              </div>
              {onDeployToSovereignEarth && roomRecord && (
                roomBridgeEligible ? (
                  <button
                    onClick={() => onDeployToSovereignEarth(roomRecord.id)}
                    disabled={roomAlreadyBridged}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      roomAlreadyBridged
                        ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-200'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-black'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>{roomAlreadyBridged ? 'Precedent Active in Nexus' : 'Bridge Evidence to Nexus'}</span>
                  </button>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 text-[11px]">
                    Archival Citation Only
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Parser Log + Inventory Combine Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 cols: Parser Log & Input */}
        <div className="lg:col-span-7 bg-[#11141D] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300 font-semibold">
              <Terminal className="w-4 h-4" />
              <span>Archive Field Transcript</span>
            </div>
            <span className="text-xs font-mono text-slate-500">Parser Ready</span>
          </div>

          <div className="h-64 overflow-y-auto space-y-2.5 pr-1 font-mono text-xs">
            {logEntries.map((entry, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border ${
                  entry.tone === 'success'
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                    : entry.tone === 'accent'
                    ? 'bg-amber-950/25 border-amber-500/30 text-amber-100'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300'
                }`}
              >
                {entry.cmd && (
                  <div className="text-[11px] text-amber-400 font-bold mb-1">&gt; {entry.cmd}</div>
                )}
                <div className="whitespace-pre-wrap leading-relaxed">{entry.text}</div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeVerb(commandInput);
              setCommandInput('');
            }}
            className="flex items-center gap-2 pt-2 border-t border-slate-800"
          >
            <span className="font-mono text-amber-400 font-bold">&gt;</span>
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder="Enter verb (look, examine, take, open, north...)"
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold whitespace-nowrap"
            >
              Execute
            </button>
          </form>
        </div>

        {/* Right 5 cols: 8-Card Visual Inventory Grid & COMBINE ITEMS */}
        <div className="lg:col-span-5 bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <Package className="w-4 h-4 text-amber-400" />
                  <span>Inventory ({inventoryIds.length})</span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  Artifacts · Documents · Notes · Tools
                </div>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Selected: {combineSelection.length}/2
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {inventoryIds.map((id) => {
                const item = allCatalog[id];
                if (!item) return null;
                const isSelected = combineSelection.includes(id);
                return (
                  <button
                    key={id}
                    onClick={() => handleToggleCombineSlot(id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                        : 'bg-slate-950/75 border-slate-800 text-slate-200 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1.5">
                      <span className="flex items-center gap-1.5">
                        {getItemVisualIcon(item.id)}
                        <span className="text-amber-300/90">{item.categoryBadge || item.classification}</span>
                      </span>
                      {item.isSynthesized ? (
                        <Sparkles className="w-3 h-3 text-amber-400" />
                      ) : (
                        <span className="text-[9px] text-slate-500">{item.classification}</span>
                      )}
                    </div>
                    <div className="text-xs font-bold leading-snug">{item.name}</div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">{item.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-800">
            <div className="text-[11px] italic text-slate-400 text-center">
              &ldquo;Evidence travels further than opinion.&rdquo;
            </div>
            <button
              onClick={handleCombineItems}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
            >
              <Combine className="w-4 h-4" />
              <span>Combine Items ({combineSelection.length}/2)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Persistent Command Verb Bar */}
      <div className="bg-[#0B0E16] border border-amber-500/30 rounded-xl p-2 flex flex-wrap items-center justify-center gap-1.5">
        {COMMAND_VERBS.map((verb) => (
          <button
            key={verb}
            onClick={() => executeVerb(verb)}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-amber-500 hover:text-black border border-slate-800 text-xs font-mono font-semibold text-amber-200 transition-colors whitespace-nowrap"
          >
            {verb}
          </button>
        ))}
      </div>
    </div>
  );
};
