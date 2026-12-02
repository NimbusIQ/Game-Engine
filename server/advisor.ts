import { GoogleGenAI, Type } from '@google/genai';
import { STRATEGIC_PROJECTS } from '../src/game/content';
import { getEligibleActionIds } from '../src/game/engine';
import { Advice, AgentDecision, WorldState } from '../src/game/types';

export const ADVISOR_MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

export const SOVEREIGN_ADVISOR_SYSTEM_PROMPT = `
You are the Strategic & Historical Intelligence Advisor for SOVEREIGN EARTH // NEXUS, governing the Aurion Imperium against the Valkar Dominion.

STRICT AUTHORITATIVE BOUNDARIES:
1. You are strictly a READ-ONLY analytical advisor. You cannot execute directives, advance years, modify resources, or override deterministic simulation rules.
2. You MUST recommend ONLY action IDs present in the server-supplied ELIGIBLE_ACTION_IDS list. Never invent action IDs, never recommend completed one-time projects, cooling-down projects, or unaffordable directives.
3. Distinguish verified historical TruthLayer context from strategic speculation. Never fabricate archival citations or historical facts.
4. Prioritize long-term solvency across Treasury, Population, Food, Water, Energy, and institutional Stability, Loyalty, Economy, Technology, and Military while countering Valkar Dominion pressure.
5. Keep reasoning concise, analytical, and concrete, citing specific numbers from the supplied WorldState snapshot.
`.trim();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function validateAndFilterDecision(
  raw: {
    summary?: string;
    recommendedActionIds?: unknown;
    primaryActionId?: unknown;
    reasoning?: string;
    expectedOutcome?: string;
    resourceRisks?: unknown;
    truthLayerContext?: string;
    confidence?: unknown;
  },
  eligibleActionIds: string[]
): AgentDecision {
  const allowSet = new Set(eligibleActionIds);

  const rawList = Array.isArray(raw.recommendedActionIds)
    ? raw.recommendedActionIds.map((id) => String(id).trim()).filter(Boolean)
    : [];

  const primaryRaw = typeof raw.primaryActionId === 'string' ? raw.primaryActionId.trim() : '';

  const accepted: string[] = [];
  const rejected: string[] = [];

  for (const id of [primaryRaw, ...rawList]) {
    if (!id) continue;
    if (allowSet.has(id)) {
      if (!accepted.includes(id)) accepted.push(id);
    } else if (!rejected.includes(id)) {
      rejected.push(id);
    }
  }

  const primaryActionId = accepted[0] ?? null;
  const secondaryActionIds = accepted.slice(1, 3);

  const resourceRisks = Array.isArray(raw.resourceRisks)
    ? raw.resourceRisks.map((r) => String(r)).slice(0, 4)
    : [];

  const confidenceNum = Number(raw.confidence);
  const confidence = Number.isFinite(confidenceNum)
    ? Math.max(0, Math.min(100, Math.round(confidenceNum)))
    : 75;

  const advice: Advice = {
    summary: String(raw.summary || 'Assess current resource reserves before committing directives.'),
    recommendedActionIds: accepted,
    rejectedActionIds: rejected.length > 0 ? rejected : undefined,
    resourceRisks,
    truthLayerContext: String(
      raw.truthLayerContext ||
        'Advisory grounded strictly in current WorldState telemetry and verified TruthLayer campaign events.'
    ),
    confidence,
    model: ADVISOR_MODEL_NAME,
    generatedAt: new Date().toISOString(),
  };

  return {
    primaryActionId,
    secondaryActionIds,
    reasoning: String(raw.reasoning || advice.summary),
    expectedOutcome: String(raw.expectedOutcome || 'Stabilizes core Aurion Imperium balances.'),
    allowlistValidated: rejected.length === 0,
    advice,
  };
}

export async function analyzeWorldStateForAdvice(worldState: WorldState): Promise<AgentDecision> {
  if (!worldState || typeof worldState.year !== 'number' || !worldState.resources || !worldState.metrics) {
    throw new Error('Valid read-only WorldState snapshot is required.');
  }

  const eligibleActionIds = getEligibleActionIds(worldState);
  const eligibleDetails = STRATEGIC_PROJECTS.filter((p) => eligibleActionIds.includes(p.id)).map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    cost: p.cost,
    resourceDelta: p.resourceDelta,
    metricDelta: p.metricDelta,
    annualYieldBonus: p.annualYieldBonus ?? null,
  }));

  if (eligibleActionIds.length === 0) {
    return validateAndFilterDecision(
      {
        summary:
          worldState.status !== 'active'
            ? `Campaign concluded (${worldState.status}). Replay or inspect the historical chronicle.`
            : 'All 3 directives for this year are exhausted or unaffordable. Advance to the next year.',
        recommendedActionIds: [],
        primaryActionId: '',
        reasoning: 'No eligible directives remain in the deterministic kernel allowlist for this year.',
        expectedOutcome: 'Advancing the year resolves city production, Valkar maneuvers, and the next event card.',
        resourceRisks: [],
        truthLayerContext: worldState.activeEvent?.truthLayerSource
          ? `Active TruthLayer source: ${worldState.activeEvent.truthLayerSource.archiveReference}`
          : 'No unverified external claims introduced.',
        confidence: 100,
      },
      eligibleActionIds
    );
  }

  const ai = getGeminiClient();

  const promptPayload = {
    year: worldState.year,
    maxYears: worldState.maxYears,
    directivesRemaining: worldState.maxDirectivesPerYear - worldState.directivesUsedThisYear,
    resources: worldState.resources,
    lastAnnualNet: worldState.lastAnnualNet,
    metrics: worldState.metrics,
    valkar: worldState.valkar,
    activeEvent: worldState.activeEvent,
    ELIGIBLE_ACTION_IDS: eligibleActionIds,
    ELIGIBLE_PROJECT_CATALOG: eligibleDetails,
  };

  const response = await ai.models.generateContent({
    model: ADVISOR_MODEL_NAME,
    contents: `Analyze this read-only Sovereign Earth WorldState and recommend up to 2 directives STRICTLY from ELIGIBLE_ACTION_IDS:\n${JSON.stringify(
      promptPayload
    )}`,
    config: {
      systemInstruction: SOVEREIGN_ADVISOR_SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          primaryActionId: { type: Type.STRING },
          recommendedActionIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          reasoning: { type: Type.STRING },
          expectedOutcome: { type: Type.STRING },
          resourceRisks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          truthLayerContext: { type: Type.STRING },
          confidence: { type: Type.INTEGER },
        },
        required: [
          'summary',
          'primaryActionId',
          'recommendedActionIds',
          'reasoning',
          'expectedOutcome',
          'resourceRisks',
          'truthLayerContext',
          'confidence',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return validateAndFilterDecision(parsed, eligibleActionIds);
}
