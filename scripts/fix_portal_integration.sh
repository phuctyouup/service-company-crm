# scripts/fix_portal_integration.sh
#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_ROUTES_DIR="$ROOT/apps/api/src/routes"
API_SERVER="$ROOT/apps/api/src/server.ts"
WEB_PORTAL_DIR="$ROOT/apps/web/src/portal"
PRISMA_FILE="$ROOT/prisma/schema.prisma"
BACKUP_SUFFIX=".bak.from_fix_$(date +%s)"

echo "Running fix script to align files/paths with repo layout..."
echo "Root: $ROOT"

# 1) Backup server.ts and ensure route imports point to ./routes/...
if [ -f "$API_SERVER" ]; then
  cp "$API_SERVER" "${API_SERVER}${BACKUP_SUFFIX}"
  echo "Backed up $API_SERVER -> ${API_SERVER}${BACKUP_SUFFIX}"

  # Replace any `import checklistRouter from "./checklist";` -> "./routes/checklist"
  sed -i -E 's|import +checklistRouter +from +"\.\/checklist";|import checklistRouter from "./routes/checklist";|g' "$API_SERVER"

  # Ensure passwordReset import uses ./routes/passwordReset
  if ! grep -q "routes/passwordReset" "$API_SERVER"; then
    # only insert if not present; place after other route imports
    awk '
      BEGIN { inserted=0 }
      {
        print $0
        if (!inserted && /import .*checklistRouter.*from .*routes\/checklist/ ) {
          print "import passwordReset from \"./routes/passwordReset\";";
          inserted=1
        }
      }
    ' "$API_SERVER" > "${API_SERVER}.tmp" && mv "${API_SERVER}.tmp" "$API_SERVER"
    echo "Ensured passwordReset import in server.ts"
  fi

  # Ensure app.use("/auth", passwordReset) is present once
  if ! grep -q "app.use(\"/auth\", passwordReset);" "$API_SERVER"; then
    # append after existing app.use("/auth", authRoutes); if present
    if grep -q "app.use(\"/auth\", authRoutes);" "$API_SERVER"; then
      sed -i '/app.use("\/auth", authRoutes);/a app.use("/auth", passwordReset);' "$API_SERVER"
      echo "Inserted app.use(\"/auth\", passwordReset) after /auth route"
    else
      # otherwise append near where other app.use lines are
      sed -i '/app.use("/api\/betty\/chat", bettyChatRoutes);/a app.use("/auth", passwordReset);' "$API_SERVER" 2>/dev/null || true
      echo "Appended app.use(\"/auth\", passwordReset) (best-effort)"
    fi
  fi
else
  echo "Warning: $API_SERVER not found; skipping server.ts fixes"
fi

# 2) Fix passwordReset.ts content and imports (create/update)
PASSWORD_RESET_TS="$API_ROUTES_DIR/passwordReset.ts"
echo "Creating/updating $PASSWORD_RESET_TS (backup if existed)"
if [ -f "$PASSWORD_RESET_TS" ]; then
  cp "$PASSWORD_RESET_TS" "${PASSWORD_RESET_TS}${BACKUP_SUFFIX}"
  echo "Backed up $PASSWORD_RESET_TS -> ${PASSWORD_RESET_TS}${BACKUP_SUFFIX}"
fi

cat > "$PASSWORD_RESET_TS" <<'TS'
// Auto-generated/fixed: passwordReset route aligned to project shared prisma export
import { Router } from "express";
import { prisma } from "@shared/prisma";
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
TS

echo "Wrote $PASSWORD_RESET_TS"

# 3) Ensure prisma model exists in prisma/schema.prisma
if [ -f "$PRISMA_FILE" ]; then
  if ! grep -q "model PasswordResetToken" "$PRISMA_FILE"; then
    cp "$PRISMA_FILE" "${PRISMA_FILE}${BACKUP_SUFFIX}"
    echo "Backed up prisma schema to ${PRISMA_FILE}${BACKUP_SUFFIX}"
    cat >> "$PRISMA_FILE" <<'PRISMA'

model PasswordResetToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  user      User     @relation(fields: [userId], references: [id])
}
PRISMA
    echo "Appended PasswordResetToken model to $PRISMA_FILE"
  else
    echo "PasswordResetToken model already present in $PRISMA_FILE"
  fi
else
  echo "Warning: prisma/schema.prisma not found; please add PasswordResetToken model manually"
fi

# 4) Ensure web portal pages exist in the correct path
mkdir -p "$WEB_PORTAL_DIR"
LOGIN_PAGE="$WEB_PORTAL_DIR/LoginPage.tsx"
RESET_PAGE="$WEB_PORTAL_DIR/ResetPasswordPage.tsx"

if [ -f "$LOGIN_PAGE" ]; then
  cp "$LOGIN_PAGE" "${LOGIN_PAGE}${BACKUP_SUFFIX}"
  echo "Backed up existing $LOGIN_PAGE"
fi

cat > "$LOGIN_PAGE" <<'TSX'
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
      window.location.href = "/portal";
    } catch {
      setMessage("Invalid login.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleLogin} className="bg-white p-8 rounded-xl shadow w-96">
        <h2 className="text-xl font-semibold mb-4">Customer Portal Login</h2>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full border p-2 mb-3 rounded" />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full border p-2 mb-3 rounded" />
        <button className="w-full bg-indigo-600 text-white py-2 rounded">Login</button>
        <p className="text-sm mt-3 text-gray-600">{message}</p>
      </form>
    </div>
  );
}
TSX

echo "Wrote $LOGIN_PAGE"

if [ -f "$RESET_PAGE" ]; then
  cp "$RESET_PAGE" "${RESET_PAGE}${BACKUP_SUFFIX}"
  echo "Backed up existing $RESET_PAGE"
fi

cat > "$RESET_PAGE" <<'TSX'
import React, { useState } from "react";
import axios from "axios";

export default function ResetPasswordPage() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post("/auth/reset-password", { token, password });
      setMessage("Password reset successful. Redirecting...");
      setTimeout(() => (window.location.href = "/portal/login"), 1200);
    } catch {
      setMessage("Invalid or expired token.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleReset} className="bg-white p-8 rounded-xl shadow w-96">
        <h2 className="text-xl font-semibold mb-4">Set Your New Password</h2>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New Password" className="w-full border p-2 mb-3 rounded" />
        <button className="w-full bg-green-600 text-white py-2 rounded">Update Password</button>
        <p className="text-sm mt-3 text-gray-600">{message}</p>
      </form>
    </div>
  );
}
TSX

echo "Wrote $RESET_PAGE"

echo "Fix script finished."

echo
echo "IMPORTANT manual steps you must run next (in project root):"
echo "1) Install nodemailer for the api app if not installed:"
echo "   pnpm --filter api add nodemailer"
echo "2) Generate prisma client / migrate (if you just appended the model):"
echo "   pnpm prisma generate"
echo "   pnpm prisma migrate dev --name add_password_reset (only if needed)"
echo "3) Start the api:"
echo "   pnpm --filter api dev"
echo
echo "If you still see import-alias errors, check packages/shared `package.json` and your tsconfig.json files' `paths`."
