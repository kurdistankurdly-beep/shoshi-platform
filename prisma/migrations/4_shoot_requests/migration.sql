-- CreateTable
CREATE TABLE "ShootRequest" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "projectId" TEXT,
    "start" TIMESTAMP(3) NOT NULL,
    "hours" INTEGER NOT NULL DEFAULT 2,
    "location" TEXT NOT NULL,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "taskId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShootRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShootRequest_taskId_key" ON "ShootRequest"("taskId");

-- CreateIndex
CREATE INDEX "ShootRequest_start_idx" ON "ShootRequest"("start");

-- AddForeignKey
ALTER TABLE "ShootRequest" ADD CONSTRAINT "ShootRequest_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShootRequest" ADD CONSTRAINT "ShootRequest_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShootRequest" ADD CONSTRAINT "ShootRequest_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

