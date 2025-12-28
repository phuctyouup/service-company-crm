import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import authRoutes from "./routes/auth";
import passwordReset from "./routes/passwordReset";
import bettyChatRoutes from "./routes/betty/chat";
import bettyTrainRoutes from "./routes/betty/train";
import documentRoutes from "./routes/portal/documents";
import jobsRouter from './routes/jobs';
import checklistRouter from "./routes/checklist";




const prisma = new PrismaClient();
const app = express();

app.use('/api/jobs', jobsRouter);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/api/checklist", checklistRouter);

// make prisma available to routes
app.locals.prisma = prisma;

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

// Mount routes
app.use("/auth", authRoutes);
app.use("/auth", passwordReset);
import passwordReset from "./routes/passwordReset";
app.use("/api/betty/chat", bettyChatRoutes);
app.use("/api/betty/train", bettyTrainRoutes);
app.use("/portal/documents", documentRoutes);

// start server
const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`🚀 API server listening on port ${port}`);
});
