CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED');
CREATE TYPE "TicketStatus" AS ENUM ('VALID', 'USED', 'CANCELLED');
CREATE TABLE "payments" (
 "id" UUID NOT NULL, "reservationId" UUID NOT NULL, "provider" TEXT NOT NULL,
 "providerReference" TEXT, "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
 "amount" DECIMAL(12,2) NOT NULL, "currency" TEXT NOT NULL, "idempotencyKey" TEXT NOT NULL,
 "rawStatus" TEXT, "paidAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "payments_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "payments_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "reservations"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "payments_providerReference_key" ON "payments"("providerReference");
CREATE UNIQUE INDEX "payments_idempotencyKey_key" ON "payments"("idempotencyKey");
CREATE INDEX "payments_reservationId_status_idx" ON "payments"("reservationId","status");
CREATE TABLE "tickets" (
 "id" UUID NOT NULL, "reservationId" UUID NOT NULL, "ticketNumber" TEXT NOT NULL,
 "qrToken" TEXT NOT NULL, "status" "TicketStatus" NOT NULL DEFAULT 'VALID',
 "usedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "tickets_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "tickets_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "reservations"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "tickets_ticketNumber_key" ON "tickets"("ticketNumber");
CREATE UNIQUE INDEX "tickets_qrToken_key" ON "tickets"("qrToken");
CREATE INDEX "tickets_reservationId_status_idx" ON "tickets"("reservationId","status");
