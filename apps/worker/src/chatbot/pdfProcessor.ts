import fs from "fs";
import path from "path";
import * as pdfParse from "pdf-parse";

export async function processPDF(
  filePath: string
): Promise<Array<{ source: string; content: string }>> {
  const ext = path.extname(filePath).toLowerCase();
  let text = "";

  if (ext === ".pdf") {
    if (!fs.existsSync(filePath)) {
      throw new Error(`PDF file not found: ${filePath}`);
    }

    const dataBuffer = fs.readFileSync(filePath);
    const header = dataBuffer.toString("utf-8", 0, 4);
    
    if (header !== "%PDF") {
      throw new Error(`Invalid PDF file (missing PDF header): ${filePath}`);
    }

    try {
      // Handle both CommonJS and ES module imports
      const pdf = (pdfParse as any).default || pdfParse;
      const parsed = await pdf(dataBuffer);
      text = parsed.text || "";
      
      console.log(`✓ Extracted ${text.length} characters from PDF`);

      if (!text || text.trim().length === 0) {
        console.warn(`⚠️ PDF contains no readable text: ${filePath}`);
        return [];
      }
    } catch (error: any) {
      console.error("Error parsing PDF:", error);
      throw new Error(`Failed to parse PDF: ${filePath} - ${error.message}`);
    }
  } else if (ext === ".txt") {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Text file not found: ${filePath}`);
    }
    text = fs.readFileSync(filePath, "utf8");
  } else {
    throw new Error(
      `Unsupported file type: ${ext}. Only .pdf and .txt are supported.`
    );
  }

  text = text.replace(/\s+/g, " ").trim();

  if (text.length === 0) {
    console.warn(`⚠️ No text content found in: ${filePath}`);
    return [];
  }

  const maxLen = 1000;
  const chunks: Array<{ source: string; content: string }> = [];
  let idx = 0;

  while (idx < text.length) {
    const chunk = text.slice(idx, idx + maxLen).trim();
    if (chunk.length > 0) {
      chunks.push({
        source: path.basename(filePath),
        content: chunk,
      });
    }
    idx += maxLen;
  }

  console.log(
    `✓ Created ${chunks.length} chunks from ${path.basename(filePath)}`
  );

  return chunks;
}
