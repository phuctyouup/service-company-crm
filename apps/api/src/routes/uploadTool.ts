import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { processPDF } from "../../../worker/src/chatbot/pdfProcessor";
import { getEmbedding } from "../../../worker/src/chatbot/embeddings";
import { storeChunk } from "../../../worker/src/chatbot/knowledgeBase";

const router = express.Router();

// Multer setup
const uploadsDir = path.join(__dirname, "..", "documents", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e6);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const upload = multer({ 
  storage,
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

// POST /api/upload
router.post("/upload", upload.array("file"), async (req, res) => {
  console.log("📤 Upload request received");
  
  try {
    const files = req.files as Express.Multer.File[];
    const customerEmail = req.body.customerEmail;

    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No files provided" });
    }

    if (!customerEmail) {
      return res.status(400).json({ error: "Missing customer email" });
    }

    console.log(`📧 Customer: ${customerEmail}`);
    console.log(`📁 Files: ${files.length}`);

    let totalChunks = 0;
    const results = [];

    for (const f of files) {
      console.log(`\n🔄 Processing: ${f.originalname}`);
      
      try {
        // 1️⃣ Process PDF into chunks
        console.log(`  📄 Extracting text...`);
        const chunks = await processPDF(f.path);
        
        if (chunks.length === 0) {
          console.log(`  ⚠️ No text found in ${f.originalname}`);
          results.push({
            file: f.originalname,
            status: 'warning',
            message: 'PDF contained no readable text'
          });
          continue;
        }

        console.log(`  ✓ Extracted ${chunks.length} chunks`);

        // 2️⃣ Generate embeddings and store
        console.log(`  🧠 Generating embeddings...`);
        let chunkCount = 0;
        
        for (const c of chunks) {
          try {
            const embedding = await getEmbedding(c.content);
            await storeChunk(c.source, c.content, embedding, customerEmail);
            chunkCount++;
          } catch (embedErr: any) {
            console.error(`  ❌ Failed to process chunk: ${embedErr.message}`);
          }
        }

        totalChunks += chunkCount;
        results.push({
          file: f.originalname,
          status: 'success',
          chunks: chunkCount
        });
        
        console.log(`  ✅ Stored ${chunkCount} chunks`);

      } catch (fileErr: any) {
        console.error(`  ❌ Failed: ${fileErr.message}`);
        results.push({
          file: f.originalname,
          status: 'error',
          error: fileErr.message
        });
      }
    }

    const successCount = results.filter(r => r.status === 'success').length;
    
    if (successCount === 0) {
      return res.status(500).json({ 
        error: "Failed to process any files",
        details: results
      });
    }

    console.log(`\n✅ Complete: ${successCount}/${files.length} files, ${totalChunks} chunks`);

    return res.json({ 
      message: `Successfully processed ${successCount}/${files.length} file(s) with ${totalChunks} chunks for ${customerEmail}`,
      results
    });

  } catch (err: any) {
    console.error("❌ Upload failed:", err);
    return res.status(500).json({ 
      error: "Server error", 
      details: err.message 
    });
  }
});

export default router;
