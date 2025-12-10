// apps/api/src/routes/dev.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();

if (process.env.NODE_ENV !== "development") {
  throw new Error("Dev login route enabled in non-dev environment!");
}

router.get("/dev/login-as-customer/:email", async (req, res) => {
  const email = decodeURIComponent(req.params.email);

  const customer = await prisma.customer.findUnique({
    where: { email },
    include: { user: true },
  });

  if (!customer) return res.status(404).send("Customer not found");

  req.logIn(
    {
      id: customer.user?.id || customer.id,
      email: customer.email,
      role: customer.user?.role || "customer",
      customerId: customer.id,
    },
    (err) => {
      if (err) return res.status(500).send(err);
      res.redirect("http://localhost:3000");
    }
  );
});

export default router;
