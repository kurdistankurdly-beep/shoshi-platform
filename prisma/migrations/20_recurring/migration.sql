-- CreateTable
CREATE TABLE "RecurringCost" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "side" "Side" NOT NULL DEFAULT 'BOTH',
    "amountUsd" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastPeriod" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecurringCost_pkey" PRIMARY KEY ("id")
);

