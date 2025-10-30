import fuzzball from 'fuzzball';
import { prisma } from './prisma';
import intentsJson from './intents.json';

type IntentLocal = {
  tag?: string | null;
  patterns: string[];
  responses: string[];
};

function localIntentMatch(message: string): { response?: string; score?: number } {
  // Check static intents JSON first (fast)
  const flatIntents: IntentLocal[] = Object.values(intentsJson).flatMap((g: any) => g.intents || []);
  let best = { response: undefined as string | undefined, score: 0 };
  for (const intent of flatIntents) {
    for (const p of intent.patterns) {
      const score = fuzzball.token_set_ratio(message, p);
      if (score > best.score) {
        best = { response: intent.responses[Math.floor(Math.random() * intent.responses.length)], score };
      }
    }
  }
  if (best.score >= 70) {
    return { response: best.response, score: best.score };
  }
  return {};
}

export async function findIntentInDB(message: string) {
  // check DB intents (staff-curated) first
  const intents = await prisma.intent.findMany();
  let bestScore = { intent: null as any, score: 0, response: undefined as string | undefined };
  for (const intent of intents) {
    const patterns: string[] = intent.patterns as any;
    for (const p of patterns) {
      const score = fuzzball.token_set_ratio(message, p);
      if (score > bestScore.score) {
        bestScore = { intent, score, response: (intent.responses as any)[Math.floor(Math.random() * (intent.responses as any).length)] };
      }
    }
  }
  if (bestScore.score >= 70) {
    return { response: bestScore.response, score: bestScore.score };
  }
  // fallback to local intents.json
  return localIntentMatch(message);
}
