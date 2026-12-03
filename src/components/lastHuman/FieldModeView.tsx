import React, { useState } from 'react';
import {
  Compass,
  Cpu,
  MapPin,
  Package,
  Radio,
  Shield,
  Terminal,
  Wrench,
} from 'lucide-react';
import { NORTH_BASIN_SITES } from '../../game/lastHuman/content';
import {
  GameCommand,
  GameMode,
  LastHumanState,
  SiteId,
  TerminalActionStep,
} from '../../game/lastHuman/types';

interface FieldModeViewProps {
  state: LastHumanState;
  onDispatch: (cmd: GameCommand) => void;
  onSwitchMode: (mode: GameMode) => void;
}

const SITE_ORDER: SiteId[] = [
  'shelter_01',
  'relay_ridge',
  'water_intake',
  'north_basin',
  'sable_archive',
];

const TERMINAL_STEPS: ReadonlyArray<{
  step: TerminalActionStep;
  label: string;
  doneKey: keyof LastHumanState['terminal'];
}> = [
  { step: 'inspect', label: '1. Inspect Bus', doneKey: 'inspected' },
  { step: 'trace', label: '2. Trace Checksum', doneKey: 'traced' },
  { step: 'reconstruct', label: '3. Reconstruct Table', doneKey: 'reconstructed' },
  { step: 'sandbox', label: '4. Sandbox Test', doneKey: 'sandboxed' },
  { step: 'restore', label: '5. Restore Link', doneKey: 'restored' },
];

export const FieldModeView: React.FC<FieldModeViewProps> = ({
  state,
  onDispatch,
  onSwitchMode,
}) => {
  const [selectedSiteId, setSelectedSiteId] = useState<SiteId>(state.survivor.locationId);
  const [terminalOpen, setTerminalOpen] = useState<boolean>(
    state.survivor.locationId === 'relay_ridge' && !state.terminal.restored
  );

  const activeSiteDef = NORTH_BASIN_SITES[selectedSiteId];
  const activeSiteRuntime = state.sites[selectedSiteId];
  const currentLocationDef = NORTH_BASIN_SITES[state.survivor.locationId];
  const isSurvivorAtSelected = state.survivor.locationId === selectedSiteId;

  return (
    <div className="space-y-4">
      {/* Main Topographic Basin Map + Contextual Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 7 cols: North Basin Field Canvas */}
        <div className="lg:col-span-7 rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263545] pb-2.5">
            <div>
              <h2 className="font-display text-base font-bold text-[#EEE8D8]">
                North Basin Field Survey
              </h2>
              <p className="text-xs text-[#C7D1D8]">
                Current Position: {currentLocationDef.name} · Weather: {state.weather}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#C7D1D8]">
              <span>Health {state.survivor.health}%</span>
              <span>Hydration {state.survivor.hydration}%</span>
              <span
                className={
                  state.survivor.exposure >= 45 ? 'text-[#D96B5F]' : 'text-[#54B7A4]'
                }
              >
                Exposure {state.survivor.exposure}%
              </span>
            </div>
          </div>

          {/* Interactive Topographic SVG Map */}
          <div className="relative rounded-lg bg-[#0C121A] border border-[#263545] overflow-hidden">
            <svg
              viewBox="0 0 840 360"
              className="w-full h-64 sm:h-72 select-none"
              role="img"
              aria-label="North Basin topographic sector map"
            >
              {/* Contour rings */}
              <ellipse cx="420" cy="180" rx="370" ry="145" fill="none" stroke="#1B2735" strokeWidth="1.5" />
              <ellipse cx="420" cy="180" rx="275" ry="105" fill="none" stroke="#1E2C3B" strokeWidth="1.5" />
              <ellipse cx="420" cy="180" rx="175" ry="65" fill="none" stroke="#223244" strokeWidth="1.5" />

              {/* Surveyed transit links */}
              <line x1="160" y1="230" x2="340" y2="120" stroke="#2F465C" strokeWidth="2" strokeDasharray="5 4" />
              <line x1="160" y1="230" x2="370" y2="285" stroke="#2F465C" strokeWidth="2" strokeDasharray="5 4" />
              <line x1="340" y1="120" x2="560" y2="215" stroke={state.sites.relay_ridge.repaired ? '#54B7A4' : '#263545'} strokeWidth="2" />
              <line x1="370" y1="285" x2="560" y2="215" stroke={state.sites.north_basin.discovered ? '#54B7A4' : '#263545'} strokeWidth="2" />
              <line x1="560" y1="215" x2="710" y2="115" stroke={state.sites.sable_archive.discovered ? '#E8B65B' : '#263545'} strokeWidth="2" strokeDasharray="4 4" />

              {SITE_ORDER.map((siteId) => {
                const site = NORTH_BASIN_SITES[siteId];
                const rt = state.sites[siteId];
                const isSelected = selectedSiteId === siteId;
                const isHere = state.survivor.locationId === siteId;
                const hasRover = state.survivor.rover.deployed && state.survivor.rover.locationId === siteId;
                const hasDrone = state.survivor.drone.deployed && state.survivor.drone.locationId === siteId;

                const strokeColor = !rt.discovered
                  ? '#3A4A5A'
                  : isSelected
                  ? '#EEE8D8'
                  : rt.repaired
                  ? '#54B7A4'
                  : '#E8B65B';

                return (
                  <g
                    key={siteId}
                    onClick={() => setSelectedSiteId(siteId)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={site.x}
                      cy={site.y}
                      r={isSelected ? 22 : 17}
                      fill={rt.discovered ? '#15212E' : '#0F1720'}
                      stroke={strokeColor}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    {isHere && (
                      <circle
                        cx={site.x}
                        cy={site.y}
                        r={8}
                        fill="#54B7A4"
                      />
                    )}
                    {hasRover && (
                      <rect
                        x={site.x + 14}
                        y={site.y - 18}
                        width={10}
                        height={10}
                        rx={2}
                        fill="#E8B65B"
                      />
                    )}
                    {hasDrone && (
                      <polygon
                        points={`${site.x - 18},${site.y - 12} ${site.x - 11},${site.y - 22} ${site.x - 4},${site.y - 12}`}
                        fill="#8BA87B"
                      />
                    )}
                    <text
                      x={site.x}
                      y={site.y + 34}
                      textAnchor="middle"
                      fill={rt.discovered ? '#EEE8D8' : '#6D7E8F'}
                      fontSize="12"
                      fontWeight="600"
                    >
                      {rt.discovered ? site.name : 'Unrevealed Signal'}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="px-3 py-2 bg-[#0F1721] border-t border-[#263545] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#C7D1D8]">
              <span>Teal Node = Survivor · Amber Square = RC Rover · Moss Triangle = Drone</span>
              <span>Select any basin node to inspect</span>
            </div>
          </div>

          {/* Survivor Skills & Field Pack Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {(
              [
                ['Fieldcraft', state.survivor.skills.fieldcraft],
                ['Systems', state.survivor.skills.systems],
                ['Civic Practice', state.survivor.skills.civic],
                ['Inquiry', state.survivor.skills.inquiry],
              ] as const
            ).map(([label, lvl]) => (
              <div
                key={label}
                className="px-3 py-2 rounded-lg bg-[#0D141D] border border-[#263545] flex items-center justify-between text-xs"
              >
                <span className="text-[#C7D1D8]">{label}</span>
                <span className="font-mono tabular-nums font-semibold text-[#EEE8D8]">
                  Lv {lvl}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right 5 cols: Selected Site Inspector & Field Actions */}
        <div className="lg:col-span-5 rounded-xl bg-[#111923] border border-[#263545] p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2 border-b border-[#263545] pb-2.5">
              <div>
                <div className="text-xs font-mono text-[#54B7A4] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{activeSiteRuntime.discovered ? activeSiteDef.subtitle : 'Signal Locked'}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#EEE8D8]">
                  {activeSiteRuntime.discovered ? activeSiteDef.name : 'Uncharted Sector'}
                </h3>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#C7D1D8]">
                Travel {selectedSiteId === 'shelter_01' ? 0 : activeSiteDef.travelEnergyCost} Energy
              </span>
            </div>

            <p className="text-sm text-[#C7D1D8] leading-relaxed">
              {activeSiteRuntime.discovered
                ? activeSiteDef.description
                : 'Restore the Relay Ridge telemetry mast to reveal exact topography and survivor routes to this sector.'}
            </p>

            {activeSiteRuntime.discovered && (
              <div className="p-3 rounded-lg bg-[#0D141D] border border-[#263545] space-y-1.5 text-xs">
                <div className="flex justify-between text-[#C7D1D8]">
                  <span>Contact / Steward</span>
                  <span className="text-[#EEE8D8] font-medium">{activeSiteDef.npcName}</span>
                </div>
                <div className="flex justify-between text-[#C7D1D8]">
                  <span>Salvage Passes Used</span>
                  <span className="font-mono tabular-nums text-[#EEE8D8]">
                    {activeSiteRuntime.scavengedCount} / 2
                  </span>
                </div>
                <div className="flex justify-between text-[#C7D1D8]">
                  <span>Equipment State</span>
                  <span
                    className={
                      activeSiteRuntime.repaired ? 'text-[#54B7A4] font-medium' : 'text-[#E8B65B] font-medium'
                    }
                  >
                    {activeSiteRuntime.repaired ? 'Operational' : 'Requires Service'}
                  </span>
                </div>
              </div>
            )}

            {/* Action Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {!isSurvivorAtSelected && (
                <button
                  onClick={() => onDispatch({ type: 'move', targetSite: selectedSiteId })}
                  disabled={!activeSiteRuntime.discovered}
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-lg bg-[#54B7A4] hover:bg-[#66C7B5] disabled:opacity-40 text-[#0B1117] font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Compass className="w-4 h-4" />
                  <span>
                    Move to {activeSiteDef.name} ({selectedSiteId === 'shelter_01' ? '0' : activeSiteDef.travelEnergyCost} Energy)
                  </span>
                </button>
              )}

              {isSurvivorAtSelected && (
                <>
                  <button
                    onClick={() => onDispatch({ type: 'interact', targetId: selectedSiteId })}
                    className="px-3 py-2 rounded-lg bg-[#1A2634] hover:bg-[#233245] border border-[#32465C] text-[#EEE8D8] text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <Shield className="w-3.5 h-3.5 text-[#54B7A4]" />
                    <span>Inspect &amp; Consult</span>
                  </button>

                  <button
                    onClick={() => onDispatch({ type: 'scavenge', siteId: selectedSiteId })}
                    disabled={activeSiteRuntime.scavengedCount >= 2}
                    className="px-3 py-2 rounded-lg bg-[#1A2634] hover:bg-[#233245] disabled:opacity-40 border border-[#32465C] text-[#EEE8D8] text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <Package className="w-3.5 h-3.5 text-[#E8B65B]" />
                    <span>Scavenge Sector</span>
                  </button>
                </>
              )}

              {selectedSiteId === 'relay_ridge' && isSurvivorAtSelected && (
                <button
                  onClick={() => setTerminalOpen((v) => !v)}
                  className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#182633] hover:bg-[#203344] border border-[#54B7A4]/50 text-[#EEE8D8] text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Terminal className="w-4 h-4 text-[#54B7A4]" />
                  <span>
                    {state.terminal.restored
                      ? 'Terminal Firmware Restored (View Log)'
                      : 'Open Relay Diagnostic Terminal'}
                  </span>
                </button>
              )}

              {isSurvivorAtSelected &&
                activeSiteDef.repairTarget &&
                !activeSiteRuntime.repaired && (
                  <button
                    onClick={() => onDispatch({ type: 'repair', siteId: selectedSiteId })}
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-lg bg-[#E8B65B] hover:bg-[#F0C473] text-[#111923] font-semibold text-xs flex items-center justify-center gap-2"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>{activeSiteDef.repairTarget.label}</span>
                  </button>
                )}

              {activeSiteRuntime.discovered && (
                <>
                  <button
                    onClick={() => onDispatch({ type: 'deploy_rover', targetSite: selectedSiteId })}
                    className="px-3 py-2 rounded-lg bg-[#0D141D] hover:bg-[#172331] border border-[#263545] text-[#C7D1D8] text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <Cpu className="w-3.5 h-3.5 text-[#E8B65B]" />
                    <span>Deploy RC Rover (2E)</span>
                  </button>
                  <button
                    onClick={() => onDispatch({ type: 'deploy_drone', targetSite: selectedSiteId })}
                    className="px-3 py-2 rounded-lg bg-[#0D141D] hover:bg-[#172331] border border-[#263545] text-[#C7D1D8] text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <Radio className="w-3.5 h-3.5 text-[#8BA87B]" />
                    <span>Deploy Drone (3E)</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {state.sites.relay_ridge.repaired && (
            <button
              onClick={() => onSwitchMode('settlement')}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#16282A] hover:bg-[#1C3538] border border-[#54B7A4]/40 text-[#EEE8D8] text-xs font-semibold transition-colors"
            >
              Open North Basin Settlement Layout &rarr;
            </button>
          )}
        </div>
      </div>

      {/* Fictional Isolated Relay Diagnostic Terminal Puzzle */}
      {terminalOpen && (
        <div className="rounded-xl bg-[#0D141D] border border-[#54B7A4]/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263545] pb-2">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#54B7A4]" />
              <h4 className="font-display text-sm font-bold text-[#EEE8D8]">
                Relay-04 Diagnostic Console (Isolated Simulation Terminal)
              </h4>
            </div>
            <span className="text-xs font-mono text-[#C7D1D8]">
              {state.terminal.restored ? 'LINK READY' : 'BOOTLOADER HALTED'}
            </span>
          </div>

          <p className="font-mono text-xs text-[#C7D1D8] bg-[#080C12] p-3 rounded-lg border border-[#263545]">
            {state.terminal.lastDiagnostic}
          </p>

          <div className="flex flex-wrap gap-2">
            {TERMINAL_STEPS.map(({ step, label, doneKey }) => {
              const completed = Boolean(state.terminal[doneKey]);
              return (
                <button
                  key={step}
                  onClick={() => onDispatch({ type: 'terminal_action', step })}
                  disabled={completed}
                  className={`px-3 py-2 rounded-lg text-xs font-mono font-medium border transition-colors ${
                    completed
                      ? 'bg-[#17302C] border-[#54B7A4] text-[#54B7A4]'
                      : 'bg-[#131E2B] hover:bg-[#1B2B3D] border-[#32465C] text-[#EEE8D8]'
                  }`}
                >
                  {completed ? `✓ ${label}` : label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
