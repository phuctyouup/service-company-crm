import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt"; // ✅ Use bcrypt instead of crypto

const router = Router();

// Admin/Customer/CSR Login
router.post("/login", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password required" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { customer: true },
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // ✅ Use bcrypt to compare
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

 // ✅ SAVE TO SESSION - THIS IS THE KEY!
    req.session.userId = user.id;
    req.session.email = user.email;
    req.session.customerId = user.customer?.id;
    
     console.log(`✅ User logged in: ${user.email}, session ID: ${req.sessionID}`);

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        customerId: user.customer?.id,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Login failed" });
  }
});

// Register new user
router.post("/register", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { email, password, name } = req.body; // ✅ Added name

  if (!email || !password || !name) {
    // ✅ Validate name
    return res
      .status(400)
      .json({ error: "Email, password, and name required" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10); // ✅ Use bcrypt

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase().trim(),
          passwordHash: hashedPassword,
          role: "customer",
        },
      });

      const customer = await tx.customer.create({
        data: {
          name, // ✅ Now this works!
          email: email.toLowerCase().trim(),
          role: "customer",
          userId: user.id,
        },
      });

      return { user, customer };
    });

    res.json({
      success: true,
      user: {
        id: result.user.id,
        email: result.user.email,
        role: result.user.role,
        customerId: result.customer.id,
      },
    });
  } catch (error: any) {
    console.error("Registration error:", error);
    if (error.code === "P2002") {
      return res.status(400).json({ error: "Email already registered" });
    }
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Logout failed" });
    }
    res.json({ success: true, message: "Logged out" });
  });
});

export default router;
