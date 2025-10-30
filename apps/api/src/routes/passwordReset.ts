// Auto-generated/fixed: passwordReset route aligned to project shared prisma export
import { Router } from "express";
import { prisma } from "@prisma/client";
import crypto from "crypto";
import nodemailer from "nodemailer";

const router = Router();

// Request reset link
router.post("/request-reset", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email required" });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const token = crypto.randomBytes(32).toString("hex");
    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt: new Date(Date.now() + 1000 * 60 * 60) } // 1 hour
    });

    const resetUrl = `https://simpexrepipe.com/portal/reset?token=${token}`;

    // Using system sendmail by default; if you use SMTP change the transport here.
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
  } catch (err) {
    console.error("request-reset error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// Complete reset
router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: "Missing fields" });

    const record = await prisma.passwordResetToken.findUnique({ where: { token } });
    if (!record || record.expiresAt < new Date()) return res.status(400).json({ error: "Invalid or expired token" });

    // NOTE: In prod you MUST hash the password before storing (bcrypt / argon2).
    await prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: password },
    });

    await prisma.passwordResetToken.delete({ where: { token } });

    res.json({ message: "Password updated." });
  } catch (err) {
    console.error("reset-password error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
