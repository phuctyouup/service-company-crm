// packages/shared/src/index.ts
export const APP_NAME = 'Customer Portal'
export * from './minio'

// Re-export Prisma
export { PrismaClient } from '@prisma/client'
export type * as Prisma from '@prisma/client'
export * from './prisma';
