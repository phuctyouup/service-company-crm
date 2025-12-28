/**
 * Mock embeddings for development
 * Returns random vectors to avoid HuggingFace API calls
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  console.log('[DEV] Using mock embeddings for:', text.substring(0, 50));
  // Return 384-dimensional random vector (matching all-MiniLM-L6-v2)
  return Array.from({ length: 384 }, () => Math.random() * 2 - 1);
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  console.log('[DEV] Using mock embeddings for', texts.length, 'texts');
  return texts.map(() => Array.from({ length: 384 }, () => Math.random() * 2 - 1));
}
