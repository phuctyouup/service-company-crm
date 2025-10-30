#!/bin/bash
set -e

echo "🚀 Setting up Customer Portal auth + password reset flow..."

# --- FRONTEND ROUTES ---

FRONTEND_PATH="apps/web/src/portal"

cat > $FRONTEND_PATH/LoginPage.tsx <<'EOF'
import React, { useState } from "react";
import axios from "axios";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post("/auth/login", { email, password }, { withCredentials: true });
      window.location.href = "/portal/dashboard";
    } catch {
      setMessage("Invalid login.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleLogin} className="bg-white p-8 rounded-xl shadow w-96">
        <h2 className="text-xl font-semibold mb-4">Customer Portal Login</h2>
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="w-full border p-2 mb-3 rounded" />
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full border p-2 mb-3 rounded" />
        <button className="w-full bg-indigo-600 text-white py-2 rounded">Login</button>
        <p className="text-sm mt-3 text-gray-600">{message}</p>
      </form>
    </div>
  );
}
EOF

cat > $FRONTEND_PATH/ResetPasswordPage.tsx <<'EOF'
import React, { useState } from "react";
import axios from "axios";

export default function ResetPasswordPage() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post("/auth/reset-password", { token, password });
      setMessage("Password reset successful. Redirecting...");
      setTimeout(() => (window.location.href = "/portal/login"), 1500);
    } catch {
      setMessage("Invalid or expired token.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleReset} className="bg-white p-8 rounded-xl shadow w-96">
        <h2 className="text-xl font-semibold mb-4">Set Your New Password</h2>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="New Password" className="w-full border p-2 mb-3 rounded" />
        <button className="w-full bg-green-600 text-white py-2 rounded">Update Password</button>
        <p className="text-sm mt-3 text-gray-600">{message}</p>
      </form>
    </div>
  );
}
EOF

# --- BACKEND AUTH + RESET ENDPOINTS ---

API_PATH="apps/api/src/routes"

cat > $API_PATH/passwordReset.ts <<'EOF'
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import nodemailer from "nodemailer";

const prisma = new PrismaClient();
const router = Router();

// --- Request reset link ---
router.post("/request-reset", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email required" });

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(404).json({ error: "User not found" });

  const token = crypto.randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: { userId: user.id, token, expiresAt: new Date(Date.now() + 1000 * 60 * 60) }
  });

  const resetUrl = `https://simpexrepipe.com/portal/reset?token=${token}`;

  const transporter = nodemailer.createTransport({
    sendmail: true,
    newline: "unix",
    path: "/usr/sbin/sendmail",
  });

  await transporter.sendMail({
    from: "no-reply@simpexrepipe.com",
    to: email,
    subject: "Reset your Customer Portal password",
    text: `Click below to set your new password:\n${resetUrl}`,
  });

  res.json({ message: "Reset link sent." });
});

// --- Complete reset ---
router.post("/reset-password", async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return res.status(400).json({ error: "Missing fields" });

  const record = await prisma.passwordResetToken.findUnique({ where: { token } });
  if (!record || record.expiresAt < new Date()) return res.status(400).json({ error: "Invalid or expired token" });

  await prisma.user.update({
    where: { id: record.userId },
    data: { passwordHash: password },
  });

  await prisma.passwordResetToken.delete({ where: { token } });

  res.json({ message: "Password updated." });
});

export default router;
EOF

# --- Update Prisma Schema ---
echo 'Adding PasswordResetToken model to prisma/schema.prisma...'
if ! grep -q "model PasswordResetToken" prisma/schema.prisma; then
cat >> prisma/schema.prisma <<'EOF'

model PasswordResetToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  user      User     @relation(fields: [userId], references: [id])
}
EOF
fi

# --- Update server.ts import ---
SERVER_FILE="apps/api/src/server.ts"
if ! grep -q "passwordReset" $SERVER_FILE; then
  sed -i '/authRoutes/a import passwordReset from "./routes/passwordReset";' $SERVER_FILE
  sed -i '/app.use("\/auth", authRoutes);/a app.use("/auth", passwordReset);' $SERVER_FILE
fi

echo "✅ Portal auth + password reset flow added successfully."
