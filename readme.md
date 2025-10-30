# 🧠 Simpex Customer Portal

Modernized monorepo for Simpex Repipe & Plumbing’s customer portal.

Customers can:
- View project status and documents
- Upload inspection reports, receipts, and contracts
- Make progress payments
- Chat with **Betty**, the virtual project coordinator

---

## 🧩 Monorepo Layout

```
/projects/customer-portal
├── apps/
│   ├── api/       → Express backend (CRM + endpoints)
│   ├── web/       → React frontend (customer portal)
│   └── worker/    → Betty AI + background jobs
├── packages/
│   └── shared/    → Shared Prisma client, types, queue
├── prisma/        → schema, migrations, seed
└── docker-compose.yml
```

---

## ⚙️ Running Locally

1. **Start dependencies**
   ```bash
   docker compose up -d
   # starts PostgreSQL, Redis, and MinIO
   ```

2. **Run API**
   ```bash
   pnpm --filter api dev
   ```

3. **Run Worker**
   ```bash
   pnpm --filter worker dev
   ```

4. **Run Web**
   ```bash
   pnpm --filter web dev
   ```

---

## 🔏 Job Queue (BullMQ + Redis)

Jobs are queued from the API and processed by the worker.

### Example: enqueue a PDF parse
```bash
curl -X POST http://localhost:4000/api/jobs/parse-pdf \
  -H "Content-Type: application/json" \
  -d '{"documentId":"123", "path":"/uploads/doc.pdf"}'
```

### Example: enqueue a chat message
```bash
curl -X POST http://localhost:4000/api/jobs/chat \
  -H "Content-Type: application/json" \
  -d '{"customerId":"c1","message":"What’s my project status?"}'
```

Worker will log:
```
Processing job: chat-request { customerId: 'c1', message: 'What’s my project status?' }
✅ Job 1 (chat-request) completed
```

---

## 🔐 Environment Variables

| Variable | Default | Description |
|-----------|----------|-------------|
| `DATABASE_URL` | `postgres://user:pass@localhost:5432/customer_portal` | Prisma DB |
| `REDIS_HOST` | `127.0.0.1` | Redis connection host |
| `REDIS_PORT` | `6379` | Redis connection port |
| `MINIO_ENDPOINT` | `localhost` | Object storage endpoint |
| `MINIO_ACCESS_KEY` | `minioadmin` | MinIO credentials |
| `MINIO_SECRET_KEY` | `minioadmin` | MinIO credentials |
| `HUGGINGFACE_TOKEN` | — | Required for embeddings model |

---

## 🧩 Future Additions

- [ ] Connect job `parse-pdf` → `pdfProcessor.ts`
- [ ] Connect job `chat-request` → `askBetty()` logic
- [ ] Add email notifications for completed jobs
- [ ] Add retry + dead-letter queues for failed jobs
- [ ] Build admin dashboard for job monitoring

---

## 🧠 Credits

Built with:
- **Express**
- **React + Tailwind**
- **BullMQ + Redis**
- **Prisma + PostgreSQL**
- **Hugging Face + PDF-Parse**
- **Turborepo + PNPM**

---

© 2025 Simpex Repipe & Plumbing

