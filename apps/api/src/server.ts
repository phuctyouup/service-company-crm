import express from "express";
import cors from "cors";
import multer from "multer";
import { PrismaClient } from "@prisma/client";
import { prisma } from "@app/shared/prisma";
import { ensureBucketsExist } from "@app/shared/minio";
import uploadTool from "./routes/uploadTool";
import estimatesRouter from "./routes/crm/estimates";
import staffRouter from "./routes/crm/staff";
import customerSearchRouter from "./routes/customers/search";
import customerRoutes from "./routes/portal/customer";
import bettyChatRoutes from "./routes/betty/chat";
import bettyTrainRoutes from "./routes/betty/train";
import authRoutes from "./routes/auth";
import passwordReset from "./routes/passwordReset";
import checklistRoutes from "./routes/checklistRoutes";
import adminRoutes from "./routes/admin";
import jobsRoutes from "./routes/crm/jobs";
import followupsRoutes from "./routes/crm/followups";
import crmStatsRoutes from "./routes/crm/stats";
import appointmentsRouter from "./routes/crm/appointments";
import documentsRouter from "./routes/customers/documents";
import devRoutes from "./routes/dev";
import session from "express-session";

const app = express();
const upload = multer({ dest: "uploads/" });

console.log("🔥 API SERVER STARTING - src/server.ts");

// CORS - MUST come before routes
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

// Body parsing - MUST come before routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// ✅ ADD SESSION MIDDLEWARE HERE
app.use(session({
  secret: 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,  // set true in production with HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000  // 24 hours
  }
}));

// Set Prisma in app.locals
app.locals.prisma = prisma;

console.log("✓ Prisma set in app.locals:", !!app.locals.prisma);
console.log("✓ Prisma type:", typeof app.locals.prisma);

// ──────────────────────────────
// DEV-ONLY: Auto-login with just an email
// ──────────────────────────────
if (process.env.NODE_ENV === "development") {
  app.use((req, res, next) => {
    const devEmail = req.headers["x-dev-auto-login"];
    if (typeof devEmail === "string" && devEmail.includes("@")) {
      // Fake authenticated user instantly
      (req as any).user = {
        id: req.headers["x-dev-user-id"] || "dev-customer-001",
        email: devEmail.toLowerCase(),
        role: "customer",
        name: devEmail.split("@")[0],
        // add any other fields your protected routes expect
      };

      console.log(`[DEV AUTO-LOGIN] ${devEmail}`);
    }
    next();
  });
}

// Dev routes (root level)

if (process.env.NODE_ENV === "development") {
  app.use(devRoutes);
}
// Routes
app.use("/api/auth", authRoutes);
app.use("/api/password-reset", passwordReset);
app.use("/api/checklist", checklistRoutes);
app.use("/api/portal/customer", customerRoutes);
app.use("/api/customers", documentsRouter);
app.use("/betty/chat", bettyChatRoutes);
app.use("/betty/train", bettyTrainRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", uploadTool);

// CRM Routes
app.use("/api/crm/jobs", jobsRoutes);
app.use("/api/crm/followups", followupsRoutes);
app.use("/api/crm/stats", crmStatsRoutes);
app.use("/api/crm/estimates", estimatesRouter);
app.use("/api/crm/staff", staffRouter);
app.use("/api/crm/appointments", appointmentsRouter);
app.use("/api/customers/search", customerSearchRouter);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Start server
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;

async function startServer() {
  try {
    // Try to ensure MinIO buckets exist, but don't fail if MinIO is down
    try {
      await ensureBucketsExist();
      console.log("✓ MinIO buckets initialized");
    } catch (minioError) {
      console.warn(
        "⚠ MinIO not available - file uploads will not work:",
        minioError instanceof Error ? minioError.message : minioError
      );
    }

    app.listen(PORT, () => {
      console.log(`✓ API server running on http://localhost:${PORT}`);
      console.log(`  Login: POST http://localhost:${PORT}/api/auth/login`);
      console.log(`  Upload: POST http://localhost:${PORT}/api/upload`);
      console.log(`  Health: GET http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
