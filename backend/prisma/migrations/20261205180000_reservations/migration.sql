CREATE TYPE "ReservationStatus" AS ENUM ('PENDING_PAYMENT', 'CONFIRMED', 'EXPIRED', 'CANCELLED');
CREATE TABLE "reservations" (
 "id" UUID NOT NULL, "reference" TEXT NOT NULL, "userId" UUID NOT NULL, "tripId" UUID NOT NULL,
 "status" "ReservationStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
 "totalAmount" DECIMAL(12,2) NOT NULL, "currency" TEXT NOT NULL DEFAULT 'XOF',
 "expiresAt" TIMESTAMP(3) NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "reservations_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "reservations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "reservations_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trips"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "reservations_reference_key" ON "reservations"("reference");
CREATE INDEX "reservations_userId_createdAt_idx" ON "reservations"("userId","createdAt");
CREATE INDEX "reservations_tripId_status_idx" ON "reservations"("tripId","status");
CREATE INDEX "reservations_status_expiresAt_idx" ON "reservations"("status","expiresAt");
CREATE TABLE "reservation_seats" (
 "id" UUID NOT NULL, "reservationId" UUID NOT NULL, "seatInventoryId" UUID NOT NULL,
 CONSTRAINT "reservation_seats_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "reservation_seats_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "reservations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "reservation_seats_seatInventoryId_fkey" FOREIGN KEY ("seatInventoryId") REFERENCES "seat_inventory"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "reservation_seats_reservationId_seatInventoryId_key" ON "reservation_seats"("reservationId","seatInventoryId");
CREATE UNIQUE INDEX "reservation_seats_seatInventoryId_key" ON "reservation_seats"("seatInventoryId");
