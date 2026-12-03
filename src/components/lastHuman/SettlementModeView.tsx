import React, { useState } from 'react';
import { Building2, Compass, Users, Zap, Droplets } from 'lucide-react';
import { BUILDING_BLUEPRINTS } from '../../game/lastHuman/content';
import { GRID_COLS, GRID_ROWS } from '../../game/lastHuman/engine';
import {
  BuildingId,
  GameCommand,
  GameMode,
  LastHumanState,
  ResourceKey,
} from '../../game/lastHuman/types';

interface SettlementModeViewProps {
  state: LastHumanState;
  onDispatch: (cmd: GameCommand) => void;
  onSwitchMode: (mode: GameMode) => void;
}

const BLUEPRINT_ORDER: BuildingId[] = [
  'shelter_quarters',
  'water_plant',
  'hydro_farm',
  'solar_battery',
  'field_clinic',
  'repair_workshop',
  'comm_relay',
  'archive_hall',
  'genesis_core',
];

const COLOR_BY_CATEGORY: Record<string, string> = {
  habitat: '#54B7A4',
  food_water: '#8BA87B',
  utilities: '#E8B65B',
  health: '#D96B5F',
  research: '#9CB2C9',
  genesis: '#EEE8D8',
};

export const SettlementModeView: React.FC<SettlementModeViewProps> = ({
  state,
  onDispatch,
  onSwitchMode,
}) => {
  const [selectedBlueprint, setSelectedBlueprint] = useState<BuildingId>('water_plant');
  const [selectedCell, setSelectedCell] = useState<{ x: number; y: number } | null>(null);

  const bp = BUILDING_BLUEPRINTS[selectedBlueprint];
  const occupyingBuilding = selectedCell
    ? state.buildings.find((b) => b.gridX === selectedCell.x && b.gridY === selectedCell.y)
    : undefined;

  const canAffordSelected = (['food', 'water', 'energy', 'materials', 'medicine', 'knowledge'] as ResourceKey[]).every(
    (k) => state.resources[k] >= (bp.cost[k] ?? 0)
  );

  const handleConfirmBuild = () => {
    if (!selectedCell || occupyingBuilding) return;
    onDispatch({
      type: 'build',
      blueprintId: selectedBlueprint,
      gridX: selectedCell.x,
      gridY: selectedCell.y,
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 7 cols: Isometric Basin Terrace Grid */}
        <div className="lg:col-span-7 rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263545] pb-2.5">
            <div>
              <h2 className="font-display text-base font-bold text-[#EEE8D8]">
                North Basin Settlement Grid
              </h2>
              <p className="text-xs text-[#C7D1D8]">
                Click an empty terrace tile to preview build cost and utility links.
              </p>
            </div>
            <button
              onClick={() => onSwitchMode('field')}
              className="px-2.5 py-1.5 rounded-lg bg-[#1A2634] hover:bg-[#233245] border border-[#32465C] text-xs font-medium text-[#EEE8D8] flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5 text-[#54B7A4]" />
              <span>Inspect in Field</span>
            </button>
          </div>

          {/* Isometric SVG Grid */}
          <div className="rounded-lg bg-[#0C121A] border border-[#263545] p-2 overflow-hidden">
            <svg
              viewBox="0 0 680 340"
              className="w-full h-72 select-none"
              role="img"
              aria-label="North Basin isometric construction grid"
            >
              {Array.from({ length: GRID_ROWS }).map((_, gy) =>
                Array.from({ length: GRID_COLS }).map((__, gx) => {
                  const tileW = 74;
                  const tileH = 38;
                  const originX = 340;
                  const originY = 44;
                  const cx = originX + (gx - gy) * (tileW / 2);
                  const cy = originY + (gx + gy) * (tileH / 2);

                  const bld = state.buildings.find((b) => b.gridX === gx && b.gridY === gy);
                  const isSelected = selectedCell?.x === gx && selectedCell?.y === gy;
                  const bldBp = bld ? BUILDING_BLUEPRINTS[bld.blueprintId] : null;
                  const accent = bldBp ? COLOR_BY_CATEGORY[bldBp.category] : '#54B7A4';

                  const pts = `${cx},${cy - tileH / 2} ${cx + tileW / 2},${cy} ${cx},${cy + tileH / 2} ${cx - tileW / 2},${cy}`;

                  return (
                    <g
                      key={`${gx}-${gy}`}
                      onClick={() => setSelectedCell({ x: gx, y: gy })}
                      className="cursor-pointer"
                    >
                      <polygon
                        points={pts}
                        fill={bld ? '#192938' : isSelected ? '#1E3142' : '#101A25'}
                        stroke={isSelected ? '#EEE8D8' : bld ? accent : '#263545'}
                        strokeWidth={isSelected ? 2 : 1.2}
                      />
                      {bld && bldBp && (
                        <>
                          <rect
                            x={cx - 14}
                            y={cy - 18}
                            width={28}
                            height={18}
                            rx={3}
                            fill={accent}
                            opacity={0.9}
                          />
                          <text
                            x={cx}
                            y={cy - 6}
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="700"
                            fill="#0D141D"
                          >
                            {bldBp.name.split(' ')[0].slice(0, 6)}
                          </text>
                        </>
                      )}
                      {!bld && (
                        <text
                          x={cx}
                          y={cy + 3}
                          textAnchor="middle"
                          fontSize="9"
                          fill="#4F6375"
                        >
                          {gx},{gy}
                        </text>
                      )}
                    </g>
                  );
                })
              )}
            </svg>
          </div>

          {/* Utility Graph Status */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-[#0D141D] border border-[#263545] flex items-center justify-between">
              <span className="text-[#C7D1D8] flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-[#E8B65B]" /> Power Net
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#EEE8D8]">
                {state.dailyProjectedOutput.energy - state.dailyUpkeep.energy >= 0 ? '+' : ''}
                {state.dailyProjectedOutput.energy - state.dailyUpkeep.energy}/d
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#0D141D] border border-[#263545] flex items-center justify-between">
              <span className="text-[#C7D1D8] flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-[#54B7A4]" /> Water Net
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#EEE8D8]">
                {state.dailyProjectedOutput.water - state.dailyUpkeep.water >= 0 ? '+' : ''}
                {state.dailyProjectedOutput.water - state.dailyUpkeep.water}/d
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#0D141D] border border-[#263545] flex items-center justify-between">
              <span className="text-[#C7D1D8] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#8BA87B]" /> Structures
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#EEE8D8]">
                {state.buildings.length}
              </span>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Blueprint Palette & Build Preview */}
        <div className="lg:col-span-5 rounded-xl bg-[#111923] border border-[#263545] p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-[#EEE8D8] border-b border-[#263545] pb-2">
              Construction Blueprints
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
              {BLUEPRINT_ORDER.map((id) => {
                const item = BUILDING_BLUEPRINTS[id];
                const isActive = selectedBlueprint === id;
                const lockedRelay = item.requiresRepairedRelay && !state.sites.relay_ridge.repaired;
                const lockedResearch =
                  item.requiresResearchId &&
                  !state.research.some((r) => r.id === item.requiresResearchId && r.completed);
                const locked = Boolean(lockedRelay || lockedResearch);

                return (
                  <button
                    key={id}
                    onClick={() => setSelectedBlueprint(id)}
                    className={`p-2 rounded-lg border text-left transition-colors ${
                      isActive
                        ? 'bg-[#1B2B3B] border-[#54B7A4] text-[#EEE8D8]'
                        : 'bg-[#0D141D] border-[#263545] text-[#C7D1D8] hover:border-[#3A4E63]'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{item.name}</div>
                    <div className="text-[10px] font-mono text-[#9CB2C9] mt-0.5">
                      {locked
                        ? lockedRelay
                          ? 'Requires Relay'
                          : 'Requires Charter'
                        : Object.entries(item.cost)
                            .map(([k, v]) => `${v} ${k}`)
                            .join(' · ')}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Blueprint Forecast */}
            <div className="p-3 rounded-lg bg-[#0D141D] border border-[#263545] space-y-2 text-xs">
              <div className="font-semibold text-[#EEE8D8]">{bp.name}</div>
              <p className="text-[#C7D1D8]">{bp.summary}</p>
              <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[#54B7A4]">
                <span>
                  Cost:{' '}
                  {Object.entries(bp.cost)
                    .map(([k, v]) => `${v} ${k}`)
                    .join(', ')}
                </span>
                {Object.keys(bp.dailyOutput).length > 0 && (
                  <span>
                    Yield:{' '}
                    {Object.entries(bp.dailyOutput)
                      .map(([k, v]) => `+${v} ${k}/d`)
                      .join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          {occupyingBuilding ? (
            <div className="p-3 rounded-lg bg-[#162330] border border-[#32465C] text-xs space-y-1">
              <div className="font-semibold text-[#EEE8D8]">
                Sector ({selectedCell?.x},{selectedCell?.y}):{' '}
                {BUILDING_BLUEPRINTS[occupyingBuilding.blueprintId].name}
              </div>
              <div className="text-[#C7D1D8]">
                Condition {occupyingBuilding.condition}% ·{' '}
                {occupyingBuilding.powered ? 'Powered' : 'Unpowered'} ·{' '}
                {occupyingBuilding.waterLinked ? 'Water Linked' : 'No Water Trunk'}
              </div>
            </div>
          ) : (
            <button
              onClick={handleConfirmBuild}
              disabled={!selectedCell || !canAffordSelected}
              className="w-full px-4 py-2.5 rounded-lg bg-[#54B7A4] hover:bg-[#66C7B5] disabled:opacity-40 text-[#0B1117] font-semibold text-xs transition-colors"
            >
              {selectedCell
                ? `Construct ${bp.name} at (${selectedCell.x}, ${selectedCell.y})`
                : 'Select an empty grid sector first'}
            </button>
          )}
        </div>
      </div>

      {/* Cohorts & Service Coverage */}
      <div className="rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[#263545] pb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#54B7A4]" />
            <h3 className="font-display text-sm font-bold text-[#EEE8D8]">
              Settlement Cohorts &amp; Stewardship Assignments
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#C7D1D8]">
            Total Basin Population: {state.cohorts.reduce((s, c) => s + c.population, 0)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {state.cohorts.map((cohort) => {
            const builtTypes = Array.from(
              new Set<BuildingId>(state.buildings.map((b) => b.blueprintId))
            );
            return (
              <div
                key={cohort.id}
                className="p-3 rounded-lg bg-[#0D141D] border border-[#263545] space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#EEE8D8]">{cohort.name}</div>
                    <div className="text-[11px] text-[#9CB2C9]">
                      {cohort.leader} · {cohort.role}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[#54B7A4]">
                    Trust {cohort.trust}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1 font-mono text-[10px] text-[#C7D1D8] tabular-nums">
                  <span>Water {cohort.waterCoverage}%</span>
                  <span>Food {cohort.foodCoverage}%</span>
                  <span>Morale {cohort.morale}%</span>
                </div>

                <div>
                  <label className="block text-[10px] text-[#9CB2C9] mb-1">
                    Assigned Facility
                  </label>
                  <select
                    value={cohort.assignedBuildingId ?? ''}
                    onChange={(e) =>
                      onDispatch({
                        type: 'assign_cohort',
                        cohortId: cohort.id,
                        buildingId: (e.target.value || null) as BuildingId | null,
                      })
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#15212E] border border-[#263545] text-[#EEE8D8] text-[11px]"
                  >
                    <option value="">General Basin Pool</option>
                    {builtTypes.map((bid) => (
                      <option key={bid} value={bid}>
                        {BUILDING_BLUEPRINTS[bid].name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
