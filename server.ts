import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  ADVISOR_MODEL_NAME,
  analyzeLastHumanSituation,
  analyzeWorldStateForAdvice,
  evaluateTrustLayerClaim,
  interpretNaturalLanguageDirective,
} from './server/advisor';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = ADVISOR_MODEL_NAME;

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

function handleApiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'Upstream Gemini API request failed.';
  const status = message.includes('GEMINI_API_KEY') ? 503 : message.includes('WorldState') ? 400 : 502;
  res.status(status).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const configured = Boolean(process.env.GEMINI_API_KEY);
    res.json({
      ok: true,
      status: 'ok',
      advisorConfigured: configured,
      geminiConfigured: configured,
      model: MODEL_NAME,
    });
  });

  app.post('/api/advice', async (req: Request, res: Response) => {
    try {
      const worldState = req.body?.worldState ?? req.body;
      const decision = await analyzeWorldStateForAdvice(worldState);
      res.json(decision);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/advisor/interpret', async (req: Request, res: Response) => {
    try {
      const worldState = req.body?.worldState;
      const intent = req.body?.intent;
      const decision = await interpretNaturalLanguageDirective(worldState, intent);
      res.json(decision);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/trust-layer/triage', async (req: Request, res: Response) => {
    try {
      const claim = req.body?.claim;
      const proposedSource = req.body?.proposedSource;
      const triage = await evaluateTrustLayerClaim(claim, proposedSource);
      res.json(triage);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/last-human/briefing', async (req: Request, res: Response) => {
    try {
      const snapshot = req.body?.snapshot;
      const question = req.body?.question || '';
      if (!snapshot || typeof snapshot.day !== 'number') {
        res.status(400).json({ error: 'Valid Last Human state snapshot is required.' });
        return;
      }
      const advice = await analyzeLastHumanSituation(snapshot, String(question));
      res.json(advice);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gemini/dynamic-event', async (req: Request, res: Response) => {
    try {
      const score = Number(req.body?.score) || 0;
      const wave = Number(req.body?.wave) || 1;
      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate a concise tactical gameplay directive (1-2 sentences) and a short title for an arcade combat simulation. Current Score: ${score}, Wave: ${wave}. Themes: cyber warfare, orbital grid telemetry, aerodynamic deflection.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              directive: { type: Type.STRING },
              color: { type: Type.STRING },
              speedMult: { type: Type.NUMBER },
              spawnRateMult: { type: Type.NUMBER },
            },
            required: ['title', 'directive', 'color', 'speedMult', 'spawnRateMult'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gemini/generate-mod', async (req: Request, res: Response) => {
    try {
      const userPrompt = String(req.body?.prompt || '').trim();
      if (!userPrompt) {
        res.status(400).json({ error: 'A game mode prompt is required.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Synthesize a playable 2D Canvas arcade game configuration for: "${userPrompt}". Choose enemyArchetypes strictly from ["scout", "tank", "illuminati_eye", "nimbus_aerovane", "boss_overlord"]. Keep playerSpeed between 0.5 and 1.1, bulletSpeed between 8 and 16, enemySpawnRate between 22 and 65, and valid hex colors in palette.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              author: { type: Type.STRING },
              version: { type: Type.STRING },
              difficultyMultiplier: { type: Type.NUMBER },
              playerSpeed: { type: Type.NUMBER },
              bulletSpeed: { type: Type.NUMBER },
              enemySpawnRate: { type: Type.NUMBER },
              enemyArchetypes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              specialRule: { type: Type.STRING },
              palette: {
                type: Type.OBJECT,
                properties: {
                  bg: { type: Type.STRING },
                  player: { type: Type.STRING },
                  accent: { type: Type.STRING },
                },
                required: ['bg', 'player', 'accent'],
              },
            },
            required: [
              'title',
              'description',
              'difficultyMultiplier',
              'playerSpeed',
              'bulletSpeed',
              'enemySpawnRate',
              'enemyArchetypes',
              'specialRule',
              'palette',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        ...parsed,
        id: `mod_${Date.now()}`,
        author: parsed.author || 'Gemini 4 Engine',
        version: parsed.version || '2026.12',
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gemini/debrief', async (req: Request, res: Response) => {
    try {
      const { score, difficulty, bossesDefeated, accuracy, nimbusPoints } = req.body ?? {};
      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Evaluate this arcade simulation run. Score: ${Number(score) || 0}, Difficulty: ${String(difficulty || 'normal')}, Bosses Neutralized: ${Number(bossesDefeated) || 0}, Accuracy: ${Number(accuracy) || 0}%, Ledger Points: ${Number(nimbusPoints) || 0}. Provide a grade (S+, A, B, or C), concise 2-sentence combat summary, specific tactical advice, and an archive rank title.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              grade: { type: Type.STRING },
              combatSummary: { type: Type.STRING },
              tacticalAdvice: { type: Type.STRING },
              illuminatiRank: { type: Type.STRING },
            },
            required: ['grade', 'combatSummary', 'tacticalAdvice', 'illuminatiRank'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gemini/analyze-evidence', async (req: Request, res: Response) => {
    try {
      const { contextType, subject, summary, items } = req.body ?? {};
      if (!subject) {
        res.status(400).json({ error: 'Analysis subject is required.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `You are an empirical historical & cryptographic research analyst. Context: ${String(contextType || 'evidence_verdict')}. Subject: ${String(subject)}. Summary: ${String(summary || '')}. Evidence Items: ${JSON.stringify(items || [])}. Distinguish verified empirical evidence from unresolved gaps or unsupported claims in 2-3 clear sentences, and provide one concrete next investigative question.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdictCategory: { type: Type.STRING },
              analysis: { type: Type.STRING },
              nextQuestion: { type: Type.STRING },
              confidenceScore: { type: Type.INTEGER },
            },
            required: ['verdictCategory', 'analysis', 'nextQuestion', 'confidenceScore'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/gemini/nimbus-draft', async (req: Request, res: Response) => {
    try {
      const { profile, selectedRecords, focusGoal } = req.body ?? {};
      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `You are an editorial & technical systems architect updating the live web profile for NIMBUS iQ AI using strictly the verified studio data below. Do NOT invent fake historical citations or unsupported claims. Focus Goal: ${String(
          focusGoal || 'Highlight evidence-driven historical investigation and deterministic simulation'
        )}. Current Profile: ${JSON.stringify(profile || {})}. Selected TruthLayer Records: ${JSON.stringify(
          selectedRecords || []
        )}. Return crisp, authoritative, non-sensational copy.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              heroHeadline: { type: Type.STRING },
              tagline: { type: Type.STRING },
              missionSummary: { type: Type.STRING },
              seoDescription: { type: Type.STRING },
              featuredSectionNote: { type: Type.STRING },
            },
            required: [
              'heroHeadline',
              'tagline',
              'missionSummary',
              'seoDescription',
              'featuredSectionNote',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        ...parsed,
        model: MODEL_NAME,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Game Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Game Studio server:', err);
  process.exit(1);
});
