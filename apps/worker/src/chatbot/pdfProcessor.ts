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
