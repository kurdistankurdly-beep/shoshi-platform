-- CreateTable
CREATE TABLE "Budget" (
    "category" TEXT NOT NULL,
    "limitUsd" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Budget_pkey" PRIMARY KEY ("category")
);

