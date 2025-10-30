#!/usr/bin/env bash
set -euo pipefail

ROOT="/projects/customer-portal"
SCHEMA="$ROOT/prisma/schema.prisma"
BACKUP="$ROOT/prisma/schema.prisma.bak.$(date +%s)"
CHATBOT_DIR="$ROOT/apps/worker/src/chatbot"
WORKER_PKG_FILTER="./apps/worker"
SEED_JS="$ROOT/prisma/seed_betty.js"
UPLOADS_DIR="$ROOT/apps/api/src/documents/uploads"

echo
echo "===================================================="
echo " THIS SCRIPT WILL DESTROY & RECREATE THE DATABASE  "
echo " - It will overwrite prisma/schema.prisma"
echo " - It will run prisma migrate reset (destructive)"
echo " - It will seed sample data including Betty intents"
echo "Make sure DATABASE_URL in your environment (.env) points to the correct DB."
echo "===================================================="
echo

read -p "Type YES to confirm and continue: " CONFIRM
if [ "$CONFIRM" != "YES" ]; then
  echo "Aborting."
  exit 1
fi

cd "$ROOT"

# Ensure workspace has prisma and @prisma/client at root to avoid pnpm CLI issues
echo "Installing prisma tool and @prisma/client at workspace root (if missing)..."
pnpm add -Dw prisma @prisma/client >/dev/null 2>&1 || true

# Backup existing schema.prisma
if [ -f "$SCHEMA" ]; then
  echo "Backing up existing prisma/schema.prisma -> $BACKUP"
  cp "$SCHEMA" "$BACKUP"
fi

# Overwrite schema.prisma with updated schema including Betty models
echo "Writing new prisma/schema.prisma..."
cat > "$SCHEMA" <<'PRISMA'
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ------------------- core models -------------------
model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  role         String   @default("customer")
  createdAt    DateTime @default(now())

  customer     Customer?
}

model Customer {
  id           String   @id @default(cuid())
  name         String
  email        String?
  role         String?            // e.g. "customer", "admin"
  workHistory  Json?              // optional structured data
  userId       String?  @unique
  user         User?    @relation(fields: [userId], references: [id])
  documents    Document[]
  orders       Order[]            // link to CRM jobs/orders
}

model Document {
  id         String   @id @default(cuid())
  customerId String
  title      String
  s3Key      String
  mimeType   String
  type       String?
  uploadedAt DateTime @default(now())

  customer   Customer @relation(fields: [customerId], references: [id])
  chunks     KnowledgeChunk[]      // relation to parsed chunks
}

model Counter {
  id    String @id
  value Int
}

model Order {
  id              String   @id @default(cuid())
  customerId      String
  status          String   @default("Active")
  tasks           Json
  inspectionDates Json
  propertyId      String?
  division        String?
  contractNumber  Int
  createdAt       DateTime @default(now())

  customer        Customer @relation(fields: [customerId], references: [id])
}

// ------------------- Betty / Chatbot models -------------------
model KnowledgeChunk {
  id             String   @id @default(cuid())
  documentId     String?              // optional link to Document
  source         String?              // filename or doc title
  customerId     String?              // optional link to a customer
  content        String
  embedding      Json                 // stored embedding array
  archived       Boolean  @default(false)
  archiveLocation String?
  createdAt      DateTime @default(now())

  document       Document? @relation(fields: [documentId], references: [id])
}

model Intent {
  id        String   @id @default(cuid())
  tag       String?             // optional tag/category
  patterns  Json                // array of patterns
  responses Json                // array of responses
  createdAt DateTime @default(now())
}

model ChatLog {
  id          String   @id @default(cuid())
  userMessage String
  botResponse String
  similarity  Float?
  createdAt   DateTime @default(now())
}
PRISMA

echo "Prisma schema written."

# Ensure uploads folder exists
echo "Ensuring uploads folder exists: $UPLOADS_DIR"
mkdir -p "$UPLOADS_DIR"
chmod 755 "$UPLOADS_DIR"

# Install worker dependencies
echo "Installing worker dependencies (@huggingface/inference, pdf-parse, fuzzball, @prisma/client) into apps/worker..."
pnpm --filter "$WORKER_PKG_FILTER" add @huggingface/inference pdf-parse fuzzball @prisma/client
pnpm --filter "$WORKER_PKG_FILTER" add -D @types/node

# Generate Prisma client
echo "Generating Prisma client..."
pnpm prisma generate

# Reset DB (destructive) and apply migrations
echo "Running prisma migrate dev to create migration (non-interactive)..."
pnpm prisma migrate dev --name add_betty_models --skip-seed || true

echo "Resetting database (destructive) to ensure clean state..."
pnpm prisma migrate reset --force --skip-seed

# Create chatbot folder and files
echo "Creating chatbot directory at $CHATBOT_DIR..."
mkdir -p "$CHATBOT_DIR"

# ---------- prisma.ts ----------
cat > "$CHATBOT_DIR/prisma.ts" <<'TS'
import { PrismaClient } from '@prisma/client';
export const prisma = new PrismaClient();
TS

# ---------- types.ts ----------
cat > "$CHATBOT_DIR/types.ts" <<'TS'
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
TS

# ---------- embeddings.ts ----------
cat > "$CHATBOT_DIR/embeddings.ts" <<'TS'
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
TS

# ---------- pdfProcessor.ts ----------
cat > "$CHATBOT_DIR/pdfProcessor.ts" <<'TS'
import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';

/**
 * processPDF(filePath): returns array of chunks { source, content }
 * - Splits by roughly 800-1200 characters per chunk (naive but OK)
 * - Accepts .pdf or .txt (for simple seed/testing)
 */
export async function processPDF(filePath: string): Promise<Array<{ source: string; content: string }>> {
  const ext = path.extname(filePath).toLowerCase();
  let text = '';
  if (ext === '.pdf') {
    const data = fs.readFileSync(filePath);
    const parsed = await pdfParse(data);
    text = parsed.text || '';
  } else {
    // fallback for .txt placeholders
    text = fs.readFileSync(filePath, 'utf8');
  }

  // normalize whitespace
  text = text.replace(/\s+/g, ' ').trim();
  const maxLen = 1000;
  const chunks: Array<{ source: string; content: string }> = [];
  let idx = 0;
  while (idx < text.length) {
    const chunk = text.slice(idx, idx + maxLen);
    chunks.push({ source: path.basename(filePath), content: chunk });
    idx += maxLen;
  }
  return chunks;
}
TS

# ---------- knowledgeBase.ts ----------
cat > "$CHATBOT_DIR/knowledgeBase.ts" <<'TS'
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
TS

# ---------- nlp.ts ----------
cat > "$CHATBOT_DIR/nlp.ts" <<'TS'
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
TS

# ---------- index.ts (askBetty) ----------
cat > "$CHATBOT_DIR/index.ts" <<'TS'
import { findIntentInDB } from './nlp';
import { getRelevantChunksByEmbedding } from './knowledgeBase';
import { prisma } from './prisma';

export async function askBetty(question: string, customerId?: string | null) {
  // 1) Check staff-curated intents or local intents
  const intent = await findIntentInDB(question);
  if (intent && (intent as any).response) {
    // log and return
    const response = (intent as any).response;
    await prisma.chatLog.create({ data: { userMessage: question, botResponse: response, similarity: (intent as any).score ?? 1 } });
    return { source: 'intent', response };
  }

  // 2) Search customer-specific chunks first
  if (customerId) {
    const customerChunks = await prisma.knowledgeChunk.findMany({
      where: { customerId, archived: false }
    });
    if (customerChunks.length > 0) {
      // compute embeddings match via getRelevantChunksByEmbedding convenience
      const matched = await getRelevantChunksByEmbedding(question, 3);
      if (matched && matched.length) {
        const best = matched[0];
        const response = best.content.slice(0, 800);
        await prisma.chatLog.create({ data: { userMessage: question, botResponse: response, similarity: best.similarity ?? 0 } });
        return { source: best.source || 'document', response };
      }
    }
  }

  // 3) Global knowledge chunks
  const matched = await getRelevantChunksByEmbedding(question, 3);
  if (matched && matched.length) {
    const best = matched[0];
    const response = best.content.slice(0, 800);
    await prisma.chatLog.create({ data: { userMessage: question, botResponse: response, similarity: best.similarity ?? 0 } });
    return { source: best.source || 'global', response };
  }

  // 4) fallback
  const fallback = "Sorry, I don't know that yet. I'll escalate this to staff.";
  await prisma.chatLog.create({ data: { userMessage: question, botResponse: fallback, similarity: 0 } });
  return { source: 'fallback', response: fallback };
}
TS

# ---------- parse-pdfs.ts (CLI) ----------
cat > "$CHATBOT_DIR/parse-pdfs.ts" <<'TS'
#!/usr/bin/env ts-node
import fs from 'fs';
import path from 'path';
import { processPDF } from './pdfProcessor';
import { storeChunk } from './knowledgeBase';

const uploads = path.join(__dirname, '..', '..', '..', 'apps', 'api', 'src', 'documents', 'uploads');

async function main() {
  console.log('Scanning uploads folder:', uploads);
  const files = fs.readdirSync(uploads).filter(f => !f.startsWith('.'));
  for (const f of files) {
    const fp = path.join(uploads, f);
    console.log('Processing', fp);
    const chunks = await processPDF(fp);
    for (const c of chunks) {
      await storeChunk(c.source, c.content, null);
    }
    console.log(`Added ${chunks.length} chunks for ${f}`);
  }
  console.log('Done.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
TS
chmod +x "$CHATBOT_DIR/parse-pdfs.ts" || true

# ---------- intents.json (seeded from uploaded intents) ----------
cat > "$CHATBOT_DIR/intents.json" <<'JSON'
{
  "greetings": {
    "intents": [
      {
        "patterns": ["hi", "hello", "hey", "good morning", "good afternoon"],
        "responses": ["Hello! I'm Betty, your plumbing assistant. How can I help you today?", "Hi there! What plumbing questions can I answer for you?"]
      }
    ]
  },
  "scheduling": {
    "intents": [
      {
        "patterns": ["what time", "when are you coming", "arrival time", "eta", "schedule appointment"],
        "responses": ["Our crew arrives between 8:00–8:30 AM. We confirm the evening before.", "Please call (555) 123-4567 to schedule."]
      }
    ]
  },
  "materials": {
    "intents": [
      {
        "patterns": ["what pipes", "pex material", "what kind of pipes", "what type of pipes"],
        "responses": ["We use premium PEX-A tubing with brass fittings. It's flexible and corrosion resistant."]
      }
    ]
  }
}
JSON

# -------------- Seed script (prisma/seed_betty.js) --------------
echo "Writing seed script to $SEED_JS..."
cat > "$SEED_JS" <<'NODE'
/**
 * prisma/seed_betty.js
 * Creates sample users, customers, orders, documents, intents and knowledge chunks.
 */
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const { getEmbedding } = require('../apps/worker/src/chatbot/embeddings');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding DB with sample data for Betty...');

  // Counter
  await prisma.counter.upsert({
    where: { id: 'contract' },
    update: { value: 1001 },
    create: { id: 'contract', value: 1001 }
  });

  // Users + Customers
  const users = [];
  for (let i = 1; i <= 3; i++) {
    const email = `test${i}@example.com`;
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: `hashed-${i}`,
        role: i === 1 ? 'admin' : 'customer'
      }
    });
    const customer = await prisma.customer.create({
      data: {
        name: `Test Customer ${i}`,
        email,
        role: 'customer',
        userId: user.id
      }
    });
    users.push({ user, customer });
  }

  // Orders
  await prisma.order.create({
    data: {
      customerId: users[0].customer.id,
      status: 'Active',
      tasks: [],
      inspectionDates: [],
      propertyId: 'prop-100',
      division: 'plumbing',
      contractNumber: 1001
    }
  });

  // Documents - create placeholder files in uploads and create Document rows
  const uploadsDir = path.join(__dirname, '..', 'apps', 'api', 'src', 'documents', 'uploads');
  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const file1 = path.join(uploadsDir, 'contract-1001.txt');
    fs.writeFileSync(file1, 'Sample contract content for contract 1001. Warranty: 2 years. Price: $1234.', 'utf8');
    const doc1 = await prisma.document.create({
      data: {
        customerId: users[0].customer.id,
        title: 'Sample Contract 1001',
        s3Key: 'local/contract-1001.txt',
        mimeType: 'text/plain',
        type: 'contract'
      }
    });

    const file2 = path.join(uploadsDir, 'warranty-1002.txt');
    fs.writeFileSync(file2, 'Warranty details: 5 year warranty on part X. See section 4.', 'utf8');
    const doc2 = await prisma.document.create({
      data: {
        customerId: users[1].customer.id,
        title: 'Warranty 1002',
        s3Key: 'local/warranty-1002.txt',
        mimeType: 'text/plain',
        type: 'warranty'
      }
    });

    // Pre-fill some knowledge chunks (embedding generation)
    const chunks = [
      { source: 'contract-1001.txt', content: 'Warranty: 2 years. Price: $1234.', customerId: users[0].customer.id },
      { source: 'warranty-1002.txt', content: 'Warranty details: 5 year warranty on part X. See section 4.', customerId: users[1].customer.id }
    ];
    for (const c of chunks) {
      // generate embedding (if HF token set)
      let emb = [];
      try {
        emb = await getEmbedding(c.content);
      } catch (err) {
        emb = Array(384).fill(0); // fallback vector
      }
      await prisma.knowledgeChunk.create({
        data: {
          documentId: null,
          source: c.source,
          content: c.content,
          embedding: emb,
          customerId: c.customerId
        }
      });
    }
  } catch (err) {
    console.warn('Could not write sample uploads or create chunks:', err);
  }

  // Seed intents from default file
  const intentsFile = path.join(__dirname, '..', 'apps', 'worker', 'src', 'chatbot', 'intents.json');
  try {
    const raw = fs.readFileSync(intentsFile, 'utf8');
    const parsed = JSON.parse(raw);
    const groups = Object.values(parsed);
    for (const group of groups) {
      const intents = group.intents || [];
      for (const intent of intents) {
        await prisma.intent.create({
          data: {
            tag: null,
            patterns: intent.patterns,
            responses: intent.responses
          }
        });
      }
    }
  } catch (err) {
    console.warn('Could not seed intents:', err);
  }

  console.log('Seeding complete.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
NODE

# ------------- Run the seed script -------------
echo "Running seed script to populate sample data..."
node "$SEED_JS"

# ------------- Final prisma generate again -------------
echo "Regenerating Prisma client..."
pnpm prisma generate

echo
echo "===================================================="
echo "Betty migration + seed complete."
echo
echo "What to try next:"
echo "  - Start worker (dev): pnpm --filter apps/worker dev  (or start the worker script you use)"
echo "  - Parse any PDFs in apps/api/src/documents/uploads: run"
echo "      pnpm --filter ./apps/worker ts-node src/chatbot/parse-pdfs.ts"
echo "  - Ask Betty programmatically from REPL:"
echo "      node -e \"(async()=>{const b=require('./apps/worker/src/chatbot/index'); console.log(await b.askBetty('what is warranty for contract 1001', ''));})();\""
echo "  - Open Prisma Studio: pnpm prisma studio"
echo
echo "Files added under $CHATBOT_DIR:"
ls -1 "$CHATBOT_DIR" || true
echo "===================================================="
