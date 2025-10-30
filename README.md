# Customer Portal Monorepo Skeleton

Generated skeleton for the unified customer portal + CRM + Betty chatbot.

Folders:
- apps/api      - Express + TypeScript API
- apps/web      - Vite + React frontend (TypeScript)
- apps/worker   - Worker for background jobs (BullMQ)
- packages/shared - Shared types, config
- prisma        - Prisma schema and migrations

Run locally:
1. Install dependencies (pnpm or npm): `pnpm install` (preferred)
2. Start services via Docker Compose: `docker compose up -d`
3. Start dev: `pnpm dev` (this will run turbo pipelines)

This skeleton provides minimal starter files to get going.
