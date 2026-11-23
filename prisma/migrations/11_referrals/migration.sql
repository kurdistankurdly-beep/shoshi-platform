-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "refCode" TEXT;

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "referrerId" TEXT,
ADD COLUMN     "rewardedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Client_refCode_key" ON "Client"("refCode");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;

