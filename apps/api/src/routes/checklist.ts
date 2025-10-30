import { Router } from "express";
import { prisma } from "@shared/prisma";



const router = Router();

// Admin: Create or update template
router.post("/templates", async (req, res) => {
  const { name, jobType, steps } = req.body;
  const template = await prisma.checklistTemplate.create({ data: { name, jobType, steps } });
  res.json(template);
});

// Admin: Assign template to customer
router.post("/assign", async (req, res) => {
  const { customerId, templateId } = req.body;
  const template = await prisma.checklistTemplate.findUnique({ where: { id: templateId } });
  if (!template) return res.status(404).json({ error: "Template not found" });

  const checklist = await prisma.customerChecklist.create({
    data: { customerId, templateId, steps: template.steps },
  });
  res.json(checklist);
});

// Admin: Update customer checklist step/status
router.put("/:customerId", async (req, res) => {
  const { customerId } = req.params;
  const { steps } = req.body;
  const updated = await prisma.customerChecklist.update({
    where: { customerId },
    data: { steps },
  });
  res.json(updated);
});

// Portal: Fetch customer checklist
router.get("/:customerId", async (req, res) => {
  const { customerId } = req.params;
  const checklist = await prisma.customerChecklist.findUnique({
    where: { customerId },
    include: { template: true },
  });
  if (!checklist) return res.status(404).json({ error: "Checklist not found" });
  res.json(checklist);
});

export default router;
