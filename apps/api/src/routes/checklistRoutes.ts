import { Router } from "express";
import { prisma } from "../prisma";

const router = Router();

/*
|--------------------------------------------------------------------------
| GET /api/checklist/templates
|--------------------------------------------------------------------------
*/
router.get("/templates", async (req, res) => {
  try {
    const templates = await prisma.checklistTemplate.findMany();
    res.json(templates);
  } catch (err) {
    console.error("GET /templates error:", err);
    res.status(500).json({ error: "Failed to load templates" });
  }
});

/*
|--------------------------------------------------------------------------
| POST /api/checklist/templates
| Store template with steps as JSON
|--------------------------------------------------------------------------
*/
router.post("/templates", async (req, res) => {
  try {
    const { name, jobType, steps } = req.body;

    const template = await prisma.checklistTemplate.create({
      data: {
        name,
        jobType,
        steps, // JSON blob
      },
    });

    res.json(template);
  } catch (err) {
    console.error("POST /templates error:", err);
    res.status(500).json({ error: "Failed to create template" });
  }
});

/*
|--------------------------------------------------------------------------
| POST /api/checklist/assign
| Creates a customer checklist with steps cloned from the template JSON
|--------------------------------------------------------------------------
*/
router.post("/assign", async (req, res) => {
  try {
    const { customerId, templateId } = req.body;

    const template = await prisma.checklistTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return res.status(404).json({ error: "Template not found" });
    }

    const checklist = await prisma.customerChecklist.create({
      data: {
        customerId,
        templateId,
        steps: template.steps,   // copy JSON steps
      },
    });

    res.json(checklist);
  } catch (err) {
    console.error("POST /assign error:", err);
    res.status(500).json({ error: "Failed to assign template" });
  }
});

/*
|--------------------------------------------------------------------------
| PUT /api/checklist/:customerId
|--------------------------------------------------------------------------
*/
router.put("/:customerId", async (req, res) => {
  try {
    const { customerId } = req.params;
    const { steps } = req.body;

    const updated = await prisma.customerChecklist.update({
      where: { customerId },
      data: { steps },
    });

    res.json(updated);
  } catch (err) {
    console.error("PUT checklist error:", err);
    res.status(500).json({ error: "Failed to update checklist" });
  }
});

/*
|--------------------------------------------------------------------------
| GET /api/checklist/:customerId
|--------------------------------------------------------------------------
*/
router.get("/:customerId", async (req, res) => {
  try {
    const { customerId } = req.params;

    const checklist = await prisma.customerChecklist.findUnique({
      where: { customerId },
      include: {
        template: true,
      },
    });

    if (!checklist) {
      return res.status(404).json({ error: "Checklist not found" });
    }

    res.json(checklist);
  } catch (err) {
    console.error("GET customer checklist error:", err);
    res.status(500).json({ error: "Failed to load checklist" });
  }
});

export default router;
