-- A free call booked from the website's /book page (Baghdad time, stored as UTC).
ALTER TABLE "Lead" ADD COLUMN "callAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "Lead_callAt_key" ON "Lead"("callAt");
