-- CreateTable
CREATE TABLE "OwnerDraw" (
    "id" TEXT NOT NULL,
    "amountUsd" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OwnerDraw_pkey" PRIMARY KEY ("id")
);

