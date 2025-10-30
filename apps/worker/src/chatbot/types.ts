export type KnowledgeChunk = {
  id?: string;
  documentId?: string | null;
  source?: string | null;
  customerId?: string | null;
  content: string;
  embedding: number[];
  archived?: boolean;
  archiveLocation?: string | null;
  createdAt?: string;
};

export type Intent = {
  id?: string;
  tag?: string | null;
  patterns: string[];
  responses: string[];
  createdAt?: string;
};
