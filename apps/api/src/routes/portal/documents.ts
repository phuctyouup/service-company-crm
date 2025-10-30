import { Router } from "express";

const router = Router();

router.get("/", async (req, res) => {
  // in future, verify auth and fetch from prisma
  res.json([]);
});

export default router;
