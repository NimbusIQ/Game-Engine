export type EnemyType = 'scout' | 'tank' | 'illuminati_eye' | 'nimbus_aerovane' | 'boss_overlord';

export interface Entity {
  x: number;
  y: number;
  radius: number;
  color: string;
}

export interface Player extends Entity {
  velocity: { x: number; y: number };
  powerups: {
    shield: number;
    rapid: number;
    chronos: number; // September/October 2026 dynamic: Time dilation
  };
  chronosEnergy: number; // 0 to 100
  accuracyStats: { shotsFired: number; hits: number };
}

export interface Enemy extends Entity {
  type: EnemyType;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shootCooldown?: number;
  angle?: number;
  phase?: number;
  specialTrait?: string;
}

export interface Projectile extends Entity {
  vx: number;
  vy: number;
  fromPlayer: boolean;
  damage: number;
  isIlluminatiBeam?: boolean;
}

export interface PowerUp extends Entity {
  type: 'shield' | 'rapid' | 'chronos' | 'nimbus_overdrive' | 'illuminati_relic';
  vx: number;
  vy: number;
  duration?: number;
}

export interface Particle extends Entity {
  vx: number;
  vy: number;
  life: number;
  opacity: number;
  shape?: 'circle' | 'triangle' | 'spark';
}

export interface HighScoreRecord {
  id: string;
  playerName: string;
  score: number;
  difficulty: 'easy' | 'normal' | 'hard' | 'illuminati';
  wave: number;
  bossesDefeated: number;
  nimbusPointsEarned: number;
  date: string;
  mcpVerified?: boolean;
}

export interface GameModConfig {
  id: string;
  title: string;
  description: string;
  author: string;
  version: string;
  difficultyMultiplier: number;
  playerSpeed: number;
  bulletSpeed: number;
  enemySpawnRate: number;
  enemyArchetypes: EnemyType[];
  specialRule?: string;
  palette: {
    bg: string;
    player: string;
    accent: string;
  };
}

export interface McpHandshakeState {
  status: 'DISCONNECTED' | 'CONNECTING' | 'ESTABLISHED' | 'ERROR';
  account: string; // NIMBUS iQ AI MCP IAM endpoint
  protocolVersion: string;
  sessionToken: string;
  nimbusPoints: number;
  lastPingMs: number;
  logs: Array<{ timestamp: string; message: string; type: 'info' | 'success' | 'warn' }>;
  availableTools: Array<{ name: string; description: string; params: string }>;
}

export interface DriveFolderItem {
  id: string;
  name: string;
  type: 'game_build' | 'shared_folder' | 'relic_archive' | 'mcp_config';
  source: 'google_drive' | 'shared_drive' | 'hard_drive' | 'illuminati_vault';
  size: string;
  updatedAt: string;
  gameData?: Partial<GameModConfig>;
  loreText?: string;
}

export interface NimbusSiteProfile {
  domain: string;
  brandName: string;
  iamAccount: string;
  tagline: string;
  quote: string;
  heroHeadline: string;
  missionSummary: string;
  seoDescription: string;
  activeCorridors: string[];
  publishedTruthLayerIds: string[];
  publishedScenarioIds: string[];
  updatedAt: string;
}

export interface NimbusAiDraft {
  heroHeadline: string;
  tagline: string;
  missionSummary: string;
  seoDescription: string;
  featuredSectionNote: string;
  model: string;
}

