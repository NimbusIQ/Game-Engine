import { HighScoreRecord, DriveFolderItem, GameModConfig } from '../types/game';

const STORAGE_KEY_SCORES = 'game_studio_high_scores_v2';
const STORAGE_KEY_CUSTOM_MODS = 'game_studio_custom_mods_v2';

export const DEFAULT_PRESET_MODS: GameModConfig[] = [
  {
    id: 'mod_nimbus_storm',
    title: 'NIMBUS iQ AI: Storm Interceptor',
    description: 'Developed with aerodynamic game logic from the NIMBUS iQ AI Dev Lab. Dodge supercell turbulence & deflect debris.',
    author: 'NIMBUS iQ AI Dev Lab',
    version: '2026.10-R3',
    difficultyMultiplier: 1.15,
    playerSpeed: 0.72,
    bulletSpeed: 12,
    enemySpawnRate: 38,
    enemyArchetypes: ['nimbus_aerovane', 'scout', 'tank'],
    specialRule: 'Every deflected aerovane projectile awards +5 Nimbus Points to the MCP ledger.',
    palette: {
      bg: '#04121F',
      player: '#38BDF8',
      accent: '#0284C7',
    },
  },
  {
    id: 'mod_illuminati_eye',
    title: 'Illuminati: Eye of Providence Protocol',
    description: 'Decoded from secret Bavarian archives. Sacred geometry bullet rings, golden relics, and 33rd degree trial.',
    author: 'The Illuminati Gaming Conclave',
    version: '33.3.0',
    difficultyMultiplier: 1.35,
    playerSpeed: 0.65,
    bulletSpeed: 10,
    enemySpawnRate: 32,
    enemyArchetypes: ['illuminati_eye', 'tank', 'boss_overlord'],
    specialRule: 'Golden relic pickups generate sacred pyramid shields and 3.33x multiplier.',
    palette: {
      bg: '#0F091A',
      player: '#FACC15',
      accent: '#EAB308',
    },
  },
  {
    id: 'mod_gemini_overdrive',
    title: 'Gemini 4+ Chronos Overdrive',
    description: 'Showcasing October 2026 game dynamics: active time-dilation, neural predictive targeting, and reactive boss mutations.',
    author: 'Google AI Studio Engine',
    version: '4.0.1-preview',
    difficultyMultiplier: 1.25,
    playerSpeed: 0.68,
    bulletSpeed: 13,
    enemySpawnRate: 30,
    enemyArchetypes: ['scout', 'tank', 'nimbus_aerovane', 'illuminati_eye', 'boss_overlord'],
    specialRule: 'Shift key engages Chronos time-dilation (50% slowdown). Accuracy increases damage.',
    palette: {
      bg: '#030712',
      player: '#00E5FF',
      accent: '#A855F7',
    },
  },
];

export const DRIVE_ARCHIVE_ITEMS: DriveFolderItem[] = [
  {
    id: 'drv_1',
    name: 'NIMBUS_iQ_AI_Storm_Interceptor.aisgame',
    type: 'game_build',
    source: 'shared_drive',
    size: '184 KB',
    updatedAt: 'October 2, 2026',
    gameData: DEFAULT_PRESET_MODS[0],
  },
  {
    id: 'drv_2',
    name: 'Illuminati: Eye of Providence Protocol.aisgame',
    type: 'game_build',
    source: 'illuminati_vault',
    size: '240 KB',
    updatedAt: 'October 1, 2026',
    gameData: DEFAULT_PRESET_MODS[1],
  },
  {
    id: 'drv_3',
    name: 'Gemini 4+ Chronos Overdrive.aisgame',
    type: 'game_build',
    source: 'google_drive',
    size: '312 KB',
    updatedAt: 'October 3, 2026',
    gameData: DEFAULT_PRESET_MODS[2],
  },
  {
    id: 'drv_4',
    name: 'Classified: Illuminati Bavarian Game Loop Ciphers.pdf',
    type: 'relic_archive',
    source: 'illuminati_vault',
    size: '4.2 MB',
    updatedAt: 'September 28, 2026',
    loreText: 'Sacred gaming parchment detailing the hidden 13 families of canvas game loops, 60 FPS harmonic ratios, and the Eye of Providence target acquisition algorithms.',
  },
  {
    id: 'drv_5',
    name: 'NIMBUS_iQ_AI_MCP_Telemetry_Config.json',
    type: 'mcp_config',
    source: 'shared_drive',
    size: '14 KB',
    updatedAt: 'December 1, 2026',
    loreText:
      'NIMBUS iQ AI telemetry schemas, TruthLayer SHA-256 verification bindings, and Sovereign Earth manifest settings maintained for Game Studio.',
  },
  {
    id: 'drv_6',
    name: 'NIMBUS_iQ_AI_TruthLayer_Portal_Bundle.json',
    type: 'mcp_config',
    source: 'google_drive',
    size: '48 KB',
    updatedAt: 'December 1, 2026',
    loreText:
      'Editable NIMBUS iQ AI web & knowledge payload built from the 5 Illuminati Evidence Campaigns, 12 TruthLayer primary records, and Sovereign Earth // Nexus.',
  },
];

class DriveStorageService {
  /**
   * Leaderboard & High Score Persistence
   */
  public getHighScores(): HighScoreRecord[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SCORES);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch {
      // ignore
    }

    // Default seeded hall of fame
    const initial: HighScoreRecord[] = [
      {
        id: 'hs_1',
        playerName: 'NIMBUS_iQ_Architect',
        score: 420,
        difficulty: 'hard',
        wave: 14,
        bossesDefeated: 4,
        nimbusPointsEarned: 185,
        date: '2026-10-02',
        mcpVerified: true,
      },
      {
        id: 'hs_2',
        playerName: 'IlluminatiGrandMaster33',
        score: 385,
        difficulty: 'illuminati',
        wave: 12,
        bossesDefeated: 3,
        nimbusPointsEarned: 140,
        date: '2026-10-01',
        mcpVerified: true,
      },
      {
        id: 'hs_3',
        playerName: 'Gemini4_Agent_Alpha',
        score: 290,
        difficulty: 'normal',
        wave: 9,
        bossesDefeated: 2,
        nimbusPointsEarned: 110,
        date: '2026-09-30',
        mcpVerified: false,
      },
      {
        id: 'hs_4',
        playerName: 'RooftopAce99',
        score: 180,
        difficulty: 'normal',
        wave: 6,
        bossesDefeated: 1,
        nimbusPointsEarned: 75,
        date: '2026-09-28',
        mcpVerified: true,
      },
    ];
    this.saveHighScoresList(initial);
    return initial;
  }

  public saveHighScoresList(list: HighScoreRecord[]) {
    try {
      localStorage.setItem(STORAGE_KEY_SCORES, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  public addScore(record: Omit<HighScoreRecord, 'id' | 'date'>): HighScoreRecord {
    const list = this.getHighScores();
    const newRecord: HighScoreRecord = {
      ...record,
      id: `hs_${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
    };
    list.push(newRecord);
    list.sort((a, b) => b.score - a.score);
    const trimmed = list.slice(0, 20); // Top 20
    this.saveHighScoresList(trimmed);
    return newRecord;
  }

  /**
   * Local Hard Drive Export / Download
   */
  public exportGameToHardDrive(config: GameModConfig) {
    const jsonString = JSON.stringify(config, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.aisgame`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Export High Scores Backup
   */
  public exportHighScoresToHardDrive() {
    const scores = this.getHighScores();
    const blob = new Blob([JSON.stringify(scores, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game_studio_leaderboard_backup_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

export const driveStorageService = new DriveStorageService();
