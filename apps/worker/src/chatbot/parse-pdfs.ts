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
