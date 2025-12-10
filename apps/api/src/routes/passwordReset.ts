// apps/api/src/routes/passwordReset.ts
import { Router } from "express";
import crypto from "crypto";
import { PrismaClient } from "@prisma/client";

const router = Router();

// Helper to hash passwords
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Request a password reset link
router.post("/request", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email required" });

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      return res.json({
        message: "If that email exists, a reset link has been sent.",
      });
    }

    // Generate token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 3600_000); // 1 hour

    // Remove previous tokens
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

    // Create new token
    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt },
    });

    // Print dev info
    console.log("\n🔑 PASSWORD RESET TOKEN:");
    console.log("Email:", email);
    console.log("Token:", token);
    console.log(
      "Reset URL: http://localhost:3001/portal/reset-password?token=" + token
    );
    console.log("Expires:", expiresAt.toLocaleString(), "\n");

    res.json({
      message: "If that email exists, a reset link has been sent.",
      dev_token: token,
      dev_url: `http://localhost:3001/portal/reset-password?token=${token}`,
    });
  } catch (err) {
    console.error("Password reset request error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// Reset the password
router.post("/reset", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const { token, password } = req.body;

    if (!token || !password)
      return res.status(400).json({ error: "Missing token or password" });

    if (password.length < 6)
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });

    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record)
      return res.status(400).json({ error: "Invalid or expired token" });

    if (record.expiresAt < new Date()) {
      await prisma.passwordResetToken.delete({ where: { token } });
      return res.status(400).json({ error: "Token has expired" });
    }

    // Update user password
    const hashedPassword = hashPassword(password);
    await prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: hashedPassword },
    });

    // Remove the token
    await prisma.passwordResetToken.delete({ where: { token } });

    console.log(`✓ Password reset successful for user: ${record.user.email}`);

    res.json({
      success: true,
      message: "Password updated successfully. You can now log in.",
    });
  } catch (err) {
    console.error("Password reset error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
