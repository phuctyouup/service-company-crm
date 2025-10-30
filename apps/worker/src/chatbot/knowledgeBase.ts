import { prisma } from './prisma';
import { getEmbedding } from './embeddings';
import { cosineSimilarity } from './embeddings';

export async function storeChunk(source: string | null, content: string, customerId?: string | null) {
  const emb = await getEmbedding(content);
  const created = await prisma.knowledgeChunk.create({
    data: {
      source,
      content,
      embedding: emb as any,
      customerId: customerId ?? null,
    }
  });
  return created;
}

export async function getRelevantChunksByEmbedding(query: string, limit = 3) {
  const qEmb = await getEmbedding(query);
  // naive: fetch all and compute similarity in JS (works for small datasets)
  const all = await prisma.knowledgeChunk.findMany({ where: { archived: false } });
  const scored = all.map(c => ({
    ...c,
    similarity: cosineSimilarity(qEmb, c.embedding as number[])
  }));
  return scored
    .sort((a, b) => (b.similarity ?? 0) - (a.similarity ?? 0))
    .slice(0, limit);
}
