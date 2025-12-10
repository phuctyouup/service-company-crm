import express from "express";
import bodyParser from "./chatbot/parse-pdfs";
import { askBetty } from "./chatbot/index"; // main logic
import { parseDocument } from "./parse-pdfs";

const app = express();
app.use(bodyParser.json());

app.post("/ask", async (req, res) => {
  try {
    const { customerId, orderId, message } = req.body;
    const reply = await askBetty({ customerId, orderId, message });
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "worker error" });
  }
});

app.post("/parse-document", async (req, res) => {
  try {
    const { customerId, filename, localPath } = req.body;
    await parseDocument({ customerId, filename, localPath });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "parse error" });
  }
});

app.listen(process.env.WORKER_HTTP_PORT || 4001, () =>
  console.log("🧠 Worker running on :4001")
);
