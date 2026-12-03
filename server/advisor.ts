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

export interface TrustLayerTriageResult {
  claim: string;
  proposedSource: string;
  aiTriageStatus: 'contested' | 'unknown' | 'fictionalized';
  bridgePermitted: false;
  epistemicSummary: string;
  requiredPrimaryEvidence: string[];
  contradictionChecks: string[];
  model: string;
  notice: string;
}

export async function interpretNaturalLanguageDirective(
  worldState: WorldState,
  playerIntent: string
): Promise<AgentDecision> {
  const cleanIntent = String(playerIntent || '').trim();
  if (!cleanIntent) {
    throw new Error('Strategic intent text is required.');
  }
  const eligibleActionIds = getEligibleActionIds(worldState);
  const eligibleDetails = STRATEGIC_PROJECTS.filter((p) => eligibleActionIds.includes(p.id)).map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    cost: p.cost,
    resourceDelta: p.resourceDelta,
    metricDelta: p.metricDelta,
  }));

  if (eligibleActionIds.length === 0) {
    return validateAndFilterDecision(
      {
        summary: 'No eligible directives remain for this year. Advance Year to reset your 3-directive quota.',
        recommendedActionIds: [],
        primaryActionId: '',
        reasoning: `Player intent "${cleanIntent}" cannot be dispatched because 0 eligible actions remain.`,
        expectedOutcome: 'Advance Year to restore directive allowance.',
        resourceRisks: [],
        truthLayerContext: 'Deterministic kernel quota enforced.',
        confidence: 100,
      },
      eligibleActionIds
    );
  }

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: ADVISOR_MODEL_NAME,
    contents: `Map the player's strategic intent onto STRICTLY allowlisted ELIGIBLE_ACTION_IDS.\nPlayer Intent: "${cleanIntent}"\nWorldState: ${JSON.stringify(
      {
        year: worldState.year,
        scenarioId: worldState.scenarioId,
        resources: worldState.resources,
        metrics: worldState.metrics,
        valkar: worldState.valkar,
        ELIGIBLE_ACTION_IDS: eligibleActionIds,
        ELIGIBLE_PROJECT_CATALOG: eligibleDetails,
      }
    )}`,
    config: {
      systemInstruction: SOVEREIGN_ADVISOR_SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          primaryActionId: { type: Type.STRING },
          recommendedActionIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          reasoning: { type: Type.STRING },
          expectedOutcome: { type: Type.STRING },
          resourceRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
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

export async function evaluateTrustLayerClaim(
  claim: string,
  proposedSource: string
): Promise<TrustLayerTriageResult> {
  const cleanClaim = String(claim || '').trim();
  const cleanSource = String(proposedSource || '').trim() || 'No primary citation supplied';
  if (!cleanClaim) {
    throw new Error('Historical claim text is required for Trust Layer triage.');
  }

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: ADVISOR_MODEL_NAME,
    contents: `Evaluate the following historical claim and proposed source for TruthLayer provenance triage. Distinguish verifiable archival anchors from missing citations or unsupported leaps. Claim: "${cleanClaim}". Proposed Source: "${cleanSource}". Choose aiTriageStatus strictly from ["contested", "unknown", "fictionalized"].`,
    config: {
      systemInstruction:
        'You are the TruthLayer Epistemic Triage Analyst. Never fabricate archival call numbers, URLs, or citations. AI evaluation NEVER promotes a claim to verified primary evidence.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          aiTriageStatus: { type: Type.STRING },
          epistemicSummary: { type: Type.STRING },
          requiredPrimaryEvidence: { type: Type.ARRAY, items: { type: Type.STRING } },
          contradictionChecks: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'aiTriageStatus',
          'epistemicSummary',
          'requiredPrimaryEvidence',
          'contradictionChecks',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const rawStatus = String(parsed.aiTriageStatus || 'unknown').toLowerCase();
  const safeStatus: 'contested' | 'unknown' | 'fictionalized' =
    rawStatus === 'contested' || rawStatus === 'fictionalized' ? rawStatus : 'unknown';

  return {
    claim: cleanClaim,
    proposedSource: cleanSource,
    aiTriageStatus: safeStatus,
    bridgePermitted: false,
    epistemicSummary: String(parsed.epistemicSummary || 'Requires independent primary archival verification.'),
    requiredPrimaryEvidence: Array.isArray(parsed.requiredPrimaryEvidence)
      ? parsed.requiredPrimaryEvidence.map(String).slice(0, 4)
      : [],
    contradictionChecks: Array.isArray(parsed.contradictionChecks)
      ? parsed.contradictionChecks.map(String).slice(0, 4)
      : [],
    model: ADVISOR_MODEL_NAME,
    notice:
      'Epistemic Rule: AI triage cannot promote claims to verified status or inject modifiers across the Trust Layer Bridge.',
  };
}

export interface LastHumanNexusAdvice {
  epistemicTag: 'verified_record' | 'inference' | 'forecast' | 'unknown';
  headline: string;
  body: string;
  citedEvidenceIds: string[];
  uncertainty: string;
  model: string;
}

export async function analyzeLastHumanSituation(
  snapshot: {
    day: number;
    stageLabel: string;
    weather: string;
    resources: Record<string, number>;
    nexusAuthority: number;
    discoveredEvidence: Array<{ id: string; title: string; epistemicTag: string; summary: string }>;
    openEvents: Array<{ id: string; title: string; summary: string }>;
  },
  question: string
): Promise<LastHumanNexusAdvice> {
  const discoveredIds = new Set(snapshot.discoveredEvidence.map((e) => e.id));
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: ADVISOR_MODEL_NAME,
    contents: `You are NEXUS, the read-only archival companion inside THE LAST HUMAN: Genesis Protocol.
Rules:
1. Cite ONLY evidence IDs present in discoveredEvidence: [${Array.from(discoveredIds).join(', ')}].
2. Explicitly separate verified_record from inference, forecast, or unknown.
3. Never issue commands directly or claim unverified facts.
4. Keep body concise (2-3 plain-language sentences).
Player Question: "${String(question || 'Summarize immediate priorities and open uncertainties.')}"
State Snapshot: ${JSON.stringify(snapshot)}`,
    config: {
      systemInstruction:
        'You are NEXUS inside North Basin Shelter 01. Be calm, precise, non-sensational, and transparent about gaps and uncertainty.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          epistemicTag: { type: Type.STRING },
          headline: { type: Type.STRING },
          body: { type: Type.STRING },
          citedEvidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          uncertainty: { type: Type.STRING },
        },
        required: ['epistemicTag', 'headline', 'body', 'citedEvidenceIds', 'uncertainty'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const rawTag = String(parsed.epistemicTag || 'inference');
  const epistemicTag: LastHumanNexusAdvice['epistemicTag'] =
    rawTag === 'verified_record' || rawTag === 'forecast' || rawTag === 'unknown'
      ? rawTag
      : 'inference';

  const citedEvidenceIds = Array.isArray(parsed.citedEvidenceIds)
    ? parsed.citedEvidenceIds.map(String).filter((id) => discoveredIds.has(id))
    : [];

  return {
    epistemicTag,
    headline: String(parsed.headline || 'North Basin Operational Briefing'),
    body: String(parsed.body || 'Review reservoir telemetry alongside manual maintenance logs before authorizing automation.'),
    citedEvidenceIds,
    uncertainty: String(parsed.uncertainty || 'Unmeasured field sites remain unverified until inspected.'),
    model: ADVISOR_MODEL_NAME,
  };
}


