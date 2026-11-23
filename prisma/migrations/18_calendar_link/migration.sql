-- AlterTable
ALTER TABLE "User" ADD COLUMN     "calToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_calToken_key" ON "User"("calToken");

