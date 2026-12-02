import { GameModConfig } from '../types/game';
import { AgentDecision, WorldState } from '../game/types';

export interface TacticalDebrief {
  grade: string;
  combatSummary: string;
  tacticalAdvice: string;
  illuminatiRank: string;
}

export interface DynamicDirectorEvent {
  title: string;
  directive: string;
  color: string;
  spawnModifier?: {
    speedMult: number;
    spawnRateMult: number;
  };
}

export interface EvidenceAiAnalysis {
  verdictCategory: string;
  analysis: string;
  nextQuestion: string;
  confidenceScore: number;
}

export interface HealthDiagnostics {
  ok: boolean;
  status: string;
  advisorConfigured: boolean;
  geminiConfigured: boolean;
  model: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || `Request failed with status ${response.status}`);
  }
  return payload as T;
}

class GeminiGameService {
  public async checkHealth(): Promise<HealthDiagnostics> {
    const response = await fetch('/api/health');
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.error || `Health check failed with status ${response.status}`);
    }
    return payload as HealthDiagnostics;
  }

  public async getSovereignAdvice(worldState: WorldState): Promise<AgentDecision> {
    return postJson<AgentDecision>('/api/advice', { worldState });
  }

  public async getDynamicEvent(score: number, wave: number): Promise<DynamicDirectorEvent> {
    const data = await postJson<{
      title: string;
      directive: string;
      color: string;
      speedMult: number;
      spawnRateMult: number;
    }>('/api/gemini/dynamic-event', { score, wave });

    return {
      title: data.title,
      directive: data.directive,
      color: data.color,
      spawnModifier: {
        speedMult: data.speedMult,
        spawnRateMult: data.spawnRateMult,
      },
    };
  }

  public async generateGameMod(userPrompt: string): Promise<GameModConfig> {
    return postJson<GameModConfig>('/api/gemini/generate-mod', { prompt: userPrompt });
  }

  public async getTacticalDebrief(stats: {
    score: number;
    difficulty: string;
    bossesDefeated: number;
    accuracy: number;
    nimbusPoints: number;
  }): Promise<TacticalDebrief> {
    return postJson<TacticalDebrief>('/api/gemini/debrief', stats);
  }

  public async analyzeEvidence(payload: {
    contextType: 'evidence_verdict' | 'babel_dispatch' | 'codex_inquiry';
    subject: string;
    summary: string;
    items: string[];
  }): Promise<EvidenceAiAnalysis> {
    return postJson<EvidenceAiAnalysis>('/api/gemini/analyze-evidence', payload);
  }
}

export const geminiGameService = new GeminiGameService();
