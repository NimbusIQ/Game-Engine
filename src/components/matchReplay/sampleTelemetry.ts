import { MatchTelemetry } from './types';

export const SAMPLE_MATCH_TELEMETRY: MatchTelemetry = {
  match_header: {
    match_id: 101,
    seed: 4242,
    faction_a: 'Solaris Alliance',
    faction_b: 'Vortex Syndicate',
    total_turns: 13,
    winner: 'TeamA',
  },
  timeline: [
    {
      turn: 1,
      actions: [
        {
          actor: 'TeamA_Tank',
          action_type: 'MOVE',
          details: { from: { x: 1, y: 2 }, to: { x: 2, y: 2 } },
        },
        {
          actor: 'TeamA_DPS',
          action_type: 'MOVE',
          details: { from: { x: 0, y: 1 }, to: { x: 1, y: 1 } },
        },
        {
          actor: 'TeamA_DPS',
          action_type: 'SKILL_ATTACK',
          details: {
            skill_name: 'Snipe Shot',
            damage: 36,
            is_critical: false,
            targets: ['TeamB_Tank'],
          },
        },
        {
          actor: 'TeamB_DPS',
          action_type: 'BASIC_ATTACK',
          details: {
            target: 'TeamA_Tank',
            damage: 20,
            is_critical: false,
          },
        },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 120, max_hp: 140, position: { x: 2, y: 2 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 90, max_hp: 90, position: { x: 1, y: 1 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 85, max_hp: 85, position: { x: 1, y: 4 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 104, max_hp: 140, position: { x: 6, y: 2 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 90, max_hp: 90, position: { x: 6, y: 1 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 7, y: 4 }, is_alive: true, skill_cooldown: 0 },
      ],
    },
    {
      turn: 2,
      actions: [
        { actor: 'TeamB_Tank', action_type: 'MOVE', details: { from: { x: 6, y: 2 }, to: { x: 5, y: 2 } } },
        { actor: 'TeamB_Tank', action_type: 'SKILL_ATTACK', details: { skill_name: 'Shield Bash', damage: 24, is_critical: false, targets: ['TeamA_Tank'] } },
        { actor: 'TeamA_Support', action_type: 'SKILL_HEAL', details: { skill_name: 'Radiant Burst', heal: 28, targets: ['TeamA_Tank'] } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 124, max_hp: 140, position: { x: 2, y: 2 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 90, max_hp: 90, position: { x: 1, y: 1 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 85, max_hp: 85, position: { x: 1, y: 4 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 104, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 90, max_hp: 90, position: { x: 6, y: 1 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 7, y: 4 }, is_alive: true, skill_cooldown: 0 },
      ],
    },
    {
      turn: 3,
      actions: [
        { actor: 'TeamA_Tank', action_type: 'MOVE', details: { from: { x: 2, y: 2 }, to: { x: 3, y: 2 } } },
        { actor: 'TeamA_Tank', action_type: 'SKILL_ATTACK', details: { skill_name: 'Shield Bash', damage: 26, is_critical: true, targets: ['TeamB_Tank'] } },
        { actor: 'TeamB_DPS', action_type: 'MOVE', details: { from: { x: 6, y: 1 }, to: { x: 5, y: 1 } } },
        { actor: 'TeamB_DPS', action_type: 'SKILL_ATTACK', details: { skill_name: 'Snipe Shot', damage: 34, is_critical: false, targets: ['TeamA_DPS'] } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 124, max_hp: 140, position: { x: 3, y: 2 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 56, max_hp: 90, position: { x: 1, y: 1 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 85, max_hp: 85, position: { x: 1, y: 4 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 78, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 90, max_hp: 90, position: { x: 5, y: 1 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 7, y: 4 }, is_alive: true, skill_cooldown: 0 },
      ],
    },
    {
      turn: 4,
      actions: [
        { actor: 'TeamA_DPS', action_type: 'BASIC_ATTACK', details: { target: 'TeamB_Tank', damage: 22, is_critical: false } },
        { actor: 'TeamB_Support', action_type: 'MOVE', details: { from: { x: 7, y: 4 }, to: { x: 6, y: 3 } } },
        { actor: 'TeamB_Support', action_type: 'SKILL_HEAL', details: { skill_name: 'Radiant Burst', heal: 26, targets: ['TeamB_Tank'] } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 124, max_hp: 140, position: { x: 3, y: 2 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 56, max_hp: 90, position: { x: 1, y: 1 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 85, max_hp: 85, position: { x: 1, y: 4 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 82, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 90, max_hp: 90, position: { x: 5, y: 1 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 6, y: 3 }, is_alive: true, skill_cooldown: 3 },
      ],
    },
    {
      turn: 5,
      actions: [
        { actor: 'TeamA_DPS', action_type: 'MOVE', details: { from: { x: 1, y: 1 }, to: { x: 2, y: 1 } } },
        { actor: 'TeamA_DPS', action_type: 'SKILL_ATTACK', details: { skill_name: 'Snipe Shot', damage: 48, is_critical: true, targets: ['TeamB_DPS'] } },
        { actor: 'TeamB_Tank', action_type: 'BASIC_ATTACK', details: { target: 'TeamA_Tank', damage: 18, is_critical: false } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 106, max_hp: 140, position: { x: 3, y: 2 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 56, max_hp: 90, position: { x: 2, y: 1 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 85, max_hp: 85, position: { x: 1, y: 4 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 82, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 42, max_hp: 90, position: { x: 5, y: 1 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 6, y: 3 }, is_alive: true, skill_cooldown: 2 },
      ],
    },
    {
      turn: 6,
      actions: [
        { actor: 'TeamA_Support', action_type: 'MOVE', details: { from: { x: 1, y: 4 }, to: { x: 2, y: 3 } } },
        { actor: 'TeamA_Support', action_type: 'SKILL_HEAL', details: { skill_name: 'Radiant Burst', heal: 30, targets: ['TeamA_DPS'] } },
        { actor: 'TeamB_DPS', action_type: 'BASIC_ATTACK', details: { target: 'TeamA_Tank', damage: 21, is_critical: false } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 85, max_hp: 140, position: { x: 3, y: 2 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 86, max_hp: 90, position: { x: 2, y: 1 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 85, max_hp: 85, position: { x: 2, y: 3 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 82, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 42, max_hp: 90, position: { x: 5, y: 1 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 6, y: 3 }, is_alive: true, skill_cooldown: 1 },
      ],
    },
    {
      turn: 7,
      actions: [
        { actor: 'TeamA_Tank', action_type: 'MOVE', details: { from: { x: 3, y: 2 }, to: { x: 4, y: 2 } } },
        { actor: 'TeamA_Tank', action_type: 'SKILL_ATTACK', details: { skill_name: 'Shield Bash', damage: 22, is_critical: false, targets: ['TeamB_Tank'] } },
        { actor: 'TeamA_DPS', action_type: 'BASIC_ATTACK', details: { target: 'TeamB_DPS', damage: 24, is_critical: false } },
        { actor: 'TeamB_DPS', action_type: 'SKILL_ATTACK', details: { skill_name: 'Snipe Shot', damage: 32, is_critical: false, targets: ['TeamA_Support'] } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 85, max_hp: 140, position: { x: 4, y: 2 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 86, max_hp: 90, position: { x: 2, y: 1 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 53, max_hp: 85, position: { x: 2, y: 3 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 60, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 18, max_hp: 90, position: { x: 5, y: 1 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 6, y: 3 }, is_alive: true, skill_cooldown: 0 },
      ],
    },
    {
      turn: 8,
      actions: [
        { actor: 'TeamA_DPS', action_type: 'BASIC_ATTACK', details: { target: 'TeamB_DPS', damage: 24, is_critical: true } },
        { actor: 'TeamB_Support', action_type: 'SKILL_HEAL', details: { skill_name: 'Radiant Burst', heal: 28, targets: ['TeamB_Tank'] } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 85, max_hp: 140, position: { x: 4, y: 2 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 86, max_hp: 90, position: { x: 2, y: 1 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 53, max_hp: 85, position: { x: 2, y: 3 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 88, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 0, max_hp: 90, position: { x: 5, y: 1 }, is_alive: false, skill_cooldown: 2 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 6, y: 3 }, is_alive: true, skill_cooldown: 3 },
      ],
    },
    {
      turn: 9,
      actions: [
        { actor: 'TeamA_DPS', action_type: 'SKILL_ATTACK', details: { skill_name: 'Snipe Shot', damage: 42, is_critical: false, targets: ['TeamB_Tank'] } },
        { actor: 'TeamB_Tank', action_type: 'SKILL_ATTACK', details: { skill_name: 'Shield Bash', damage: 25, is_critical: false, targets: ['TeamA_Tank'] } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 60, max_hp: 140, position: { x: 4, y: 2 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 86, max_hp: 90, position: { x: 2, y: 1 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 53, max_hp: 85, position: { x: 2, y: 3 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 46, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 0, max_hp: 90, position: { x: 5, y: 1 }, is_alive: false, skill_cooldown: 2 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 6, y: 3 }, is_alive: true, skill_cooldown: 2 },
      ],
    },
    {
      turn: 10,
      actions: [
        { actor: 'TeamA_Support', action_type: 'SKILL_HEAL', details: { skill_name: 'Radiant Burst', heal: 34, targets: ['TeamA_Tank'] } },
        { actor: 'TeamA_Tank', action_type: 'BASIC_ATTACK', details: { target: 'TeamB_Tank', damage: 24, is_critical: false } },
        { actor: 'TeamB_Support', action_type: 'MOVE', details: { from: { x: 6, y: 3 }, to: { x: 5, y: 3 } } },
        { actor: 'TeamB_Support', action_type: 'BASIC_ATTACK', details: { target: 'TeamA_Tank', damage: 14, is_critical: false } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 80, max_hp: 140, position: { x: 4, y: 2 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 86, max_hp: 90, position: { x: 2, y: 1 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 53, max_hp: 85, position: { x: 2, y: 3 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 22, max_hp: 140, position: { x: 5, y: 2 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 0, max_hp: 90, position: { x: 5, y: 1 }, is_alive: false, skill_cooldown: 2 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 5, y: 3 }, is_alive: true, skill_cooldown: 1 },
      ],
    },
    {
      turn: 11,
      actions: [
        { actor: 'TeamA_Tank', action_type: 'SKILL_ATTACK', details: { skill_name: 'Shield Bash', damage: 28, is_critical: true, targets: ['TeamB_Tank'] } },
        { actor: 'TeamB_Support', action_type: 'BASIC_ATTACK', details: { target: 'TeamA_Tank', damage: 15, is_critical: false } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 65, max_hp: 140, position: { x: 4, y: 2 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 86, max_hp: 90, position: { x: 2, y: 1 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 53, max_hp: 85, position: { x: 2, y: 3 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 0, max_hp: 140, position: { x: 5, y: 2 }, is_alive: false, skill_cooldown: 1 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 0, max_hp: 90, position: { x: 5, y: 1 }, is_alive: false, skill_cooldown: 2 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 85, max_hp: 85, position: { x: 5, y: 3 }, is_alive: true, skill_cooldown: 0 },
      ],
    },
    {
      turn: 12,
      actions: [
        { actor: 'TeamA_DPS', action_type: 'MOVE', details: { from: { x: 2, y: 1 }, to: { x: 3, y: 1 } } },
        { actor: 'TeamA_DPS', action_type: 'SKILL_ATTACK', details: { skill_name: 'Snipe Shot', damage: 54, is_critical: true, targets: ['TeamB_Support'] } },
        { actor: 'TeamA_Tank', action_type: 'MOVE', details: { from: { x: 4, y: 2 }, to: { x: 4, y: 3 } } },
        { actor: 'TeamA_Tank', action_type: 'BASIC_ATTACK', details: { target: 'TeamB_Support', damage: 19, is_critical: false } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 65, max_hp: 140, position: { x: 4, y: 3 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 86, max_hp: 90, position: { x: 3, y: 1 }, is_alive: true, skill_cooldown: 3 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 53, max_hp: 85, position: { x: 2, y: 3 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 0, max_hp: 140, position: { x: 5, y: 2 }, is_alive: false, skill_cooldown: 1 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 0, max_hp: 90, position: { x: 5, y: 1 }, is_alive: false, skill_cooldown: 2 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 12, max_hp: 85, position: { x: 5, y: 3 }, is_alive: true, skill_cooldown: 0 },
      ],
    },
    {
      turn: 13,
      actions: [
        { actor: 'TeamA_DPS', action_type: 'BASIC_ATTACK', details: { target: 'TeamB_Support', damage: 22, is_critical: false } },
      ],
      board_state: [
        { unit_id: 'TeamA_Tank', name: 'Solaris Guardian', hp: 65, max_hp: 140, position: { x: 4, y: 3 }, is_alive: true, skill_cooldown: 1 },
        { unit_id: 'TeamA_DPS', name: 'Solaris Ranger', hp: 86, max_hp: 90, position: { x: 3, y: 1 }, is_alive: true, skill_cooldown: 2 },
        { unit_id: 'TeamA_Support', name: 'Solaris Cleric', hp: 53, max_hp: 85, position: { x: 2, y: 3 }, is_alive: true, skill_cooldown: 0 },
        { unit_id: 'TeamB_Tank', name: 'Vortex Juggernaut', hp: 0, max_hp: 140, position: { x: 5, y: 2 }, is_alive: false, skill_cooldown: 1 },
        { unit_id: 'TeamB_DPS', name: 'Vortex Striker', hp: 0, max_hp: 90, position: { x: 5, y: 1 }, is_alive: false, skill_cooldown: 2 },
        { unit_id: 'TeamB_Support', name: 'Vortex Weaver', hp: 0, max_hp: 85, position: { x: 5, y: 3 }, is_alive: false, skill_cooldown: 0 },
      ],
    },
  ],
};
