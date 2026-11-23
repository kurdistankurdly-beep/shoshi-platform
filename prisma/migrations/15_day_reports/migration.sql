-- CreateTable
CREATE TABLE "DayReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "day" TIMESTAMP(3) NOT NULL,
    "done" TEXT NOT NULL,
    "blockers" TEXT,
    "tomorrow" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DayReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DayReport_day_idx" ON "DayReport"("day");

-- CreateIndex
CREATE UNIQUE INDEX "DayReport_userId_day_key" ON "DayReport"("userId", "day");

-- AddForeignKey
ALTER TABLE "DayReport" ADD CONSTRAINT "DayReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

