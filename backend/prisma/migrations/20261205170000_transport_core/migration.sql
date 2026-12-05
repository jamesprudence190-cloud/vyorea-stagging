CREATE TYPE "VehicleStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "TripStatus" AS ENUM ('SCHEDULED', 'CANCELLED', 'COMPLETED');
CREATE TYPE "SeatStatus" AS ENUM ('AVAILABLE', 'HELD', 'BOOKED');

CREATE TABLE "vehicles" (
 "id" UUID NOT NULL, "companyId" UUID NOT NULL, "label" TEXT NOT NULL,
 "registrationNumber" TEXT NOT NULL, "seatCapacity" INTEGER NOT NULL,
 "status" "VehicleStatus" NOT NULL DEFAULT 'ACTIVE',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "vehicles_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "vehicles_companyId_registrationNumber_key" ON "vehicles"("companyId","registrationNumber");
CREATE INDEX "vehicles_companyId_status_idx" ON "vehicles"("companyId","status");

CREATE TABLE "routes" (
 "id" UUID NOT NULL, "companyId" UUID NOT NULL, "originCity" TEXT NOT NULL,
 "destinationCity" TEXT NOT NULL, "estimatedDurationMin" INTEGER NOT NULL,
 "distanceKm" DECIMAL(9,2), "isActive" BOOLEAN NOT NULL DEFAULT true,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "routes_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "routes_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "routes_originCity_destinationCity_isActive_idx" ON "routes"("originCity","destinationCity","isActive");
CREATE INDEX "routes_companyId_idx" ON "routes"("companyId");

CREATE TABLE "trips" (
 "id" UUID NOT NULL, "routeId" UUID NOT NULL, "vehicleId" UUID NOT NULL,
 "departureAt" TIMESTAMP(3) NOT NULL, "arrivalAt" TIMESTAMP(3) NOT NULL,
 "price" DECIMAL(12,2) NOT NULL, "currency" TEXT NOT NULL DEFAULT 'XOF',
 "status" "TripStatus" NOT NULL DEFAULT 'SCHEDULED',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "trips_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "trips_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "trips_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "trips_departureAt_status_idx" ON "trips"("departureAt","status");
CREATE INDEX "trips_routeId_departureAt_idx" ON "trips"("routeId","departureAt");

CREATE TABLE "seat_inventory" (
 "id" UUID NOT NULL, "tripId" UUID NOT NULL, "seatNumber" TEXT NOT NULL,
 "status" "SeatStatus" NOT NULL DEFAULT 'AVAILABLE',
 CONSTRAINT "seat_inventory_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "seat_inventory_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "seat_inventory_tripId_seatNumber_key" ON "seat_inventory"("tripId","seatNumber");
CREATE INDEX "seat_inventory_tripId_status_idx" ON "seat_inventory"("tripId","status");
