import { HfInference } from '@huggingface/inference';

const HF_TOKEN = process.env.HUGGINGFACE_API_KEY || process.env.HF_API_TOKEN || '';

if (!HF_TOKEN) {
  console.warn('⚠️  Warning: HUGGINGFACE_API_KEY is not set. Embeddings will fail.');
}

// Use the new Inference Providers API endpoint
const hf = new HfInference(HF_TOKEN, {
  baseUrl: "https://router.huggingface.co/hf-inference"
});

// Use a consistent model across your app
const EMBEDDING_MODEL = 'sentence-transformers/all-MiniLM-L6-v2';
// This model produces 384-dimensional embeddings

/**
 * getEmbedding(text): returns a float[] embedding
 * Uses sentence-transformers model via Hugging Face Inference API
 */
export async function getEmbedding(text: string): Promise<number[]> {
  try {
    const result = await hf.featureExtraction({
      model: EMBEDDING_MODEL,
      inputs: text
    });
    
    // The result can be:
    // - A flat array of numbers (single embedding)
    // - A nested array [[numbers]] (batched)
    
    if (Array.isArray(result)) {
      // If it's nested, get the first embedding
      if (Array.isArray(result[0])) {
        return result[0].map((v: any) => Number(v));
      }
      // If it's flat, return as-is
      return result.map((v: any) => Number(v));
    }
    
    // Fallback
    console.error('Unexpected embedding format:', typeof result);
    return [];
    
  } catch (error: any) {
    console.error('❌ Hugging Face embedding failed:', error.message);
    
    // Fallback to random embedding (384 dimensions for all-MiniLM-L6-v2)
    console.warn('⚠️  Using random embedding as fallback');
    return Array.from({ length: 384 }, () => Math.random() - 0.5);
  }
}

/**
 * Compute cosine similarity between two embeddings
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a || !b || a.length !== b.length) {
    console.warn('Invalid vectors for cosine similarity');
    return 0;
  }
  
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
