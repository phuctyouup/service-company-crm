import { Router } from "express";

const router = Router();

router.post("/", async (req, res) => {
  // TODO: enqueue background job for worker
  res.json({ message: "job queued (placeholder)" });
});

export default router;
