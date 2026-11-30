-- Full money terms: discount, tax, payment terms, partial payments, refunds, credit notes and money settings.
CREATE TYPE "PaymentKind" AS ENUM ('PAYMENT', 'REFUND', 'CREDIT');

ALTER TABLE "Invoice" ADD COLUMN "discountUsd" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "taxPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "termsDays" INTEGER,
ADD COLUMN "note" TEXT,
ADD COLUMN "rateIqd" INTEGER;

CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "kind" "PaymentKind" NOT NULL DEFAULT 'PAYMENT',
    "invoiceId" TEXT NOT NULL,
    "amountUsd" INTEGER NOT NULL,
    "method" TEXT,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Payment_number_key" ON "Payment"("number");
CREATE INDEX "Payment_invoiceId_idx" ON "Payment"("invoiceId");
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- An invoice can now have several payments, so several income rows.
DROP INDEX "Transaction_invoiceId_key";
CREATE INDEX "Transaction_invoiceId_idx" ON "Transaction"("invoiceId");
ALTER TABLE "Transaction" ADD COLUMN "paymentId" TEXT;
CREATE UNIQUE INDEX "Transaction_paymentId_key" ON "Transaction"("paymentId");
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Earlier paid invoices: their income becomes a payment with a receipt number.
INSERT INTO "Payment" ("id", "number", "kind", "invoiceId", "amountUsd", "method", "date", "createdAt")
SELECT 'pay_' || t."id", 'RC-' || (1000 + ROW_NUMBER() OVER (ORDER BY t."date", t."id")), 'PAYMENT', t."invoiceId", t."amountUsd", i."method", t."date", t."date"
FROM "Transaction" t JOIN "Invoice" i ON i."id" = t."invoiceId";
UPDATE "Transaction" SET "paymentId" = 'pay_' || "id" WHERE "invoiceId" IS NOT NULL;

CREATE TABLE "Setting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);
