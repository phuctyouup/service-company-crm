/*
  Warnings:

  - Added the required column `updatedAt` to the `Customer` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "billingAddress" TEXT,
ADD COLUMN     "billingCity" TEXT,
ADD COLUMN     "billingSameAsService" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "billingState" TEXT,
ADD COLUMN     "billingZip" TEXT,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "gateInstructions" TEXT,
ADD COLUMN     "gateType" TEXT,
ADD COLUMN     "initialRequest" TEXT,
ADD COLUMN     "isGated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastName" TEXT,
ADD COLUMN     "preferredContact" TEXT,
ADD COLUMN     "primaryPhone" TEXT,
ADD COLUMN     "referralSource" TEXT,
ADD COLUMN     "secondaryPhone" TEXT,
ADD COLUMN     "serviceAddress" TEXT,
ADD COLUMN     "serviceCity" TEXT,
ADD COLUMN     "serviceState" TEXT,
ADD COLUMN     "serviceZip" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Estimate" ADD COLUMN     "bathrooms" INTEGER,
ADD COLUMN     "bedrooms" INTEGER,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "createdByName" TEXT,
ADD COLUMN     "hasLeak" BOOLEAN,
ADD COLUMN     "hasWaterFiltration" BOOLEAN,
ADD COLUMN     "serviceDescription" TEXT,
ADD COLUMN     "stories" INTEGER,
ADD COLUMN     "yearBuilt" INTEGER,
ALTER COLUMN "amount" DROP NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "name" TEXT;

-- CreateTable
CREATE TABLE "EstimateAppointment" (
    "id" TEXT NOT NULL,
    "estimateId" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "assignedTo" TEXT NOT NULL,
    "assignedToId" TEXT,
    "assignedRole" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EstimateAppointment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EstimateAppointment_estimateId_key" ON "EstimateAppointment"("estimateId");

-- CreateIndex
CREATE INDEX "EstimateAppointment_scheduledDate_idx" ON "EstimateAppointment"("scheduledDate");

-- CreateIndex
CREATE INDEX "EstimateAppointment_assignedToId_idx" ON "EstimateAppointment"("assignedToId");

-- CreateIndex
CREATE INDEX "Customer_primaryPhone_idx" ON "Customer"("primaryPhone");

-- CreateIndex
CREATE INDEX "Customer_email_idx" ON "Customer"("email");

-- CreateIndex
CREATE INDEX "Customer_lastName_idx" ON "Customer"("lastName");

-- CreateIndex
CREATE INDEX "Estimate_type_idx" ON "Estimate"("type");

-- AddForeignKey
ALTER TABLE "EstimateAppointment" ADD CONSTRAINT "EstimateAppointment_estimateId_fkey" FOREIGN KEY ("estimateId") REFERENCES "Estimate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
