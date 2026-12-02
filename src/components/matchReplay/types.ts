export type MatchActionType = 'MOVE' | 'BASIC_ATTACK' | 'SKILL_ATTACK' | 'SKILL_HEAL';

export interface MatchHeader {
  match_id: number;
  seed: number;
  faction_a: string;
  faction_b: string;
  total_turns: number;
  winner: 'TeamA' | 'TeamB' | 'Draw';
}

export interface GridPosition {
  x: number;
  y: number;
}

export interface MatchActionDetails {
  from?: GridPosition;
  to?: GridPosition;
  target?: string;
  targets?: string[];
  skill_name?: string;
  damage?: number;
  heal?: number;
  is_critical?: boolean;
}

export interface MatchAction {
  actor: string;
  action_type: MatchActionType;
  details: MatchActionDetails;
}

export interface BoardUnitSnapshot {
  unit_id: string;
  name: string;
  hp: number;
  max_hp: number;
  position: GridPosition;
  is_alive: boolean;
  skill_cooldown: number;
}

export interface TimelineTurn {
  turn: number;
  actions: MatchAction[];
  board_state: BoardUnitSnapshot[];
}

export interface MatchTelemetry {
  match_header: MatchHeader;
  timeline: TimelineTurn[];
}

export interface TelemetryValidationResult {
  valid: boolean;
  error?: string;
  data?: MatchTelemetry;
}

const VALID_ACTIONS: MatchActionType[] = ['MOVE', 'BASIC_ATTACK', 'SKILL_ATTACK', 'SKILL_HEAL'];
const VALID_WINNERS = ['TeamA', 'TeamB', 'Draw'];

export function validateMatchTelemetry(raw: unknown): TelemetryValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Root payload must be a JSON object.' };
  }

  const obj = raw as Record<string, unknown>;
  const header = obj.match_header as Record<string, unknown> | undefined;

  if (!header || typeof header !== 'object') {
    return { valid: false, error: 'Missing required "match_header" object.' };
  }

  if (typeof header.match_id !== 'number' || typeof header.seed !== 'number') {
    return { valid: false, error: '"match_header.match_id" and "match_header.seed" must be numbers.' };
  }

  if (typeof header.faction_a !== 'string' || typeof header.faction_b !== 'string') {
    return { valid: false, error: '"match_header.faction_a" and "match_header.faction_b" must be strings.' };
  }

  if (typeof header.total_turns !== 'number' || header.total_turns < 1) {
    return { valid: false, error: '"match_header.total_turns" must be a positive integer.' };
  }

  if (typeof header.winner !== 'string' || !VALID_WINNERS.includes(header.winner)) {
    return { valid: false, error: '"match_header.winner" must be TeamA, TeamB, or Draw.' };
  }

  if (!Array.isArray(obj.timeline) || obj.timeline.length === 0) {
    return { valid: false, error: '"timeline" must be a non-empty array of turns.' };
  }

  for (let i = 0; i < obj.timeline.length; i++) {
    const frame = obj.timeline[i] as Record<string, unknown>;
    if (typeof frame.turn !== 'number') {
      return { valid: false, error: `Timeline frame ${i} is missing numeric "turn".` };
    }
    if (!Array.isArray(frame.actions)) {
      return { valid: false, error: `Turn ${frame.turn} is missing "actions" array.` };
    }
    for (const act of frame.actions as Array<Record<string, unknown>>) {
      if (typeof act.actor !== 'string' || !VALID_ACTIONS.includes(act.action_type as MatchActionType)) {
        return { valid: false, error: `Turn ${frame.turn} contains invalid action_type or actor.` };
      }
      if (!act.details || typeof act.details !== 'object') {
        return { valid: false, error: `Turn ${frame.turn} action by ${act.actor} is missing "details" object.` };
      }
    }
    if (!Array.isArray(frame.board_state)) {
      return { valid: false, error: `Turn ${frame.turn} is missing "board_state" array.` };
    }
  }

  return { valid: true, data: raw as MatchTelemetry };
}
