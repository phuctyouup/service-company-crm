import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { processPDF } from "../../../worker/src/chatbot/pdfProcessor";
import { getEmbedding } from "../../../worker/src/chatbot/embeddings";
import { storeChunk } from "../../../worker/src/chatbot/knowledgeBase";

const router = express.Router();

// Multer setup - store in uploads folder inside API
const uploadsDir = path.join(__dirname, "..", "documents", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e6);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const upload = multer({ storage });

// POST /api/upload
// Expects fields: customerEmail (string), file (single or multiple)
router.post("/upload", upload.array("file"), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    const customerEmail = req.body.customerEmail;

    if (!files || files.length === 0) return res.status(400).json({ error: "No files provided" });
    if (!customerEmail) return res.status(400).json({ error: "Missing customer email" });

    let totalChunks = 0;

    for (const f of files) {
      // 1️⃣ Process PDF into chunks
      const chunks = await processPDF(f.path);

      // 2️⃣ Generate embeddings for each chunk
      for (const c of chunks) {
        const embedding = await getEmbedding(c.content);
        await storeChunk(c.source, c.content, embedding, customerEmail);
      }

      totalChunks += chunks.length;
    }

    return res.json({ message: `Successfully uploaded ${files.length} file(s) with ${totalChunks} chunks for ${customerEmail}` });
  } catch (err: any) {
    console.error("Upload failed:", err);
    return res.status(500).json({ error: "Server error", details: err.message });
  }
});

export default router;
