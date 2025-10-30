import { HfInference } from '@huggingface/inference';

const HF_TOKEN = process.env.HF_API_TOKEN || '';

if (!HF_TOKEN) {
  console.warn('Warning: HF_API_TOKEN is not set. Embeddings will fail until set.');
}

const hf = new HfInference(HF_TOKEN);

/**
 * getEmbedding(text): returns a float[] embedding (uses sentence-transformers model)
 */
export async function getEmbedding(text: string): Promise<number[]> {
  const resp = await hf.featureExtraction({
    model: 'sentence-transformers/all-MiniLM-L6-v2',
    inputs: text
  });
  // resp may be nested arrays depending on model; flatten to 1d float array
  if (Array.isArray(resp) && Array.isArray(resp[0])) {
    return resp[0].map((v: any) => Number(v));
  }
  // otherwise try to coerce
  return Array.isArray(resp) ? resp.map((v: any) => Number(v)) : [];
}

export function cosineSimilarity(a: number[], b: number[]) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
