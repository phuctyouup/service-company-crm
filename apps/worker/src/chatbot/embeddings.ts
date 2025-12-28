/**
 * Mock embeddings for demo/presentation
 * Returns random vectors instead of real HuggingFace API calls
 */

const EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2";

export async function generateEmbedding(text: string): Promise<number[]> {
  console.log('[DEMO] Using mock embeddings for:', text.substring(0, 50));
  // Return 384-dimensional random vector (matching all-MiniLM-L6-v2)
  return Array.from({ length: 384 }, () => Math.random() * 2 - 1);
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  console.log('[DEMO] Using mock embeddings for', texts.length, 'texts');
  return texts.map(() => Array.from({ length: 384 }, () => Math.random() * 2 - 1));
}

// Alias for compatibility with existing code
export async function getEmbedding(text: string): Promise<number[]> {
  return generateEmbedding(text);
}

// Cosine similarity function
export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a || !b || a.length !== b.length) return 0;
  
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  
  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  
  return dotProduct / (magnitudeA * magnitudeB);
}
